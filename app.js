import "dotenv/config";
import express from "express";
import path from "path";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getDatabase } from "firebase-admin/database";
import argon2 from "argon2";
import crypto from "crypto";
import cookieParser from "cookie-parser";

const app = express();
app.use(express.json(), cookieParser(), express.urlencoded({ extended: true }));
app.use(express.static(path.join(import.meta.dirname, "public")));

if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
    databaseURL: process.env.PUBLIC_FIREBASE_DATABASE_URL,
  });
}
const db = getDatabase();

const error = (res, status, msg) => res.json({ status, msg });
const invalid = (u) => u === 0 || u === 1;
const getVal = async (p) => (await db.ref(p).once("value")).val();
const chatKey = (a, b) => [a, b].sort().join("-");
const wrap = (fn) => async (...args) => {
  try { await fn(...args); } catch { error(args[1], 500, "Internal server error"); }
};

async function insertdb(field, name, data, unique = 1) {
  return db.ref(`${field}/${name}`).transaction((e) => (unique && e !== null ? undefined : data));
}

async function newsession(res, username) {
  const session = crypto.randomUUID();
  const expires = Date.now() + 24 * 60 * 60 * 1000;
  const data = await insertdb("sessions", session, { username, expires });
  res.cookie("session", session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: new Date(expires),
  });
  return data.committed;
}

async function getsession(session) {
  const data = await getVal(`sessions/${session}`);
  if (!data) return 0;
  return data.expires < Date.now() ? 1 : data.username;
}

// Resolves req.username from the session cookie. On an invalid/expired
// session, calls `fail(res)` (default: send nothing, matching prior routes
// that just returned without a response) instead of calling next().
const requireAuth = (fail = () => {}) => wrap(async (req, res, next) => {
  const username = await getsession(req.cookies?.session);
  if (invalid(username)) {
    if (username === 1) await db.ref(`sessions/${req.cookies.session}`).remove();
    return fail(res);
  }
  req.username = username;
  next();
});

app.post("/search", wrap(async (req, res) => {
  const { username } = req.body;
  const data = username && await getVal(`users/${username}`);
  if (!data) return error(res, 404, "User not found");
  res.json({ status: 200, fullname: data.fullname, profile: data.profile });
}));

app.post("/signup", wrap(async (req, res) => {
  const { fullname, username, password } = req.body;
  const hashed = await argon2.hash(password);
  const data = await insertdb("users", username, { fullname, profile: "default", password: hashed });
  if (!data.committed) return error(res, 400, "Username not available");
  if (await newsession(res, username)) res.json({ status: 200 });
}));

app.get("/session", requireAuth((res) => error(res, 401, "No session")), wrap(async (req, res) => {
  const { username } = req;
  const data = await getVal(`users/${username}`);
  if (!data) return;

  const knowns = Object.keys(data.knowns && typeof data.knowns === "object" ? data.knowns : {});
  const klist = Object.fromEntries(await Promise.all(knowns.map(async (k) => {
    const kd = (await getVal(`users/${k}`)) || {};
    return [k, { fullname: kd.fullname, profile: kd.profile }];
  })));

  const rawInbox = await getVal(`inboxes/inbox-${username}`);
  const inboxdata = rawInbox && typeof rawInbox === "object" ? rawInbox : {};
  const partnerKeys = Object.keys(inboxdata);
  await Promise.all(partnerKeys.map(async (k) => {
    const kd = (await getVal(`users/${k}`)) || {};
    inboxdata[k].fullname = kd.fullname || k;
    inboxdata[k].profile = kd.profile || "";
  }));
  const sortedInboxData = Object.fromEntries(
    partnerKeys
      .sort((a, b) => (inboxdata[b].date || 0) - (inboxdata[a].date || 0))
      .map((k) => [k, inboxdata[k]])
  );

  res.json({
    status: 200, username, fullname: data.fullname, profile: data.profile,
    knowns: klist, inbox: sortedInboxData,
  });
}));

app.post("/signin", wrap(async (req, res) => {
  const { username, password } = req.body;
  const data = await getVal(`users/${username}`);
  if (!data || !(await argon2.verify(data.password, password))) return error(res, 401, "Invalid credentials");
  if (await newsession(res, username)) res.json({ status: 200 });
}));

app.post("/send", requireAuth(), wrap(async (req, res) => {
  const sender = req.username;
  const { receiver, content } = req.body;
  const [rcvrdata, sndr] = await Promise.all([getVal(`users/${receiver}`), getVal(`users/${sender}`)]);
  if (!rcvrdata) return;
  const seen = sender === receiver;
  const date = Date.now();
  await Promise.all([
    db.ref(`chats/${chatKey(sender, receiver)}`).push().set({ sender, receiver, content, date, seen }),
    insertdb(`inboxes/inbox-${receiver}`, sender, { fullname: sndr.fullname, profile: sndr.profile, content, date, seen, sender }, 0),
    insertdb(`inboxes/inbox-${sender}`, receiver, { fullname: rcvrdata.fullname, profile: rcvrdata.profile, content, date, seen, sender }, 0),
  ]);
  res.json({ status: 200 });
}));

app.get("/firebase-token", requireAuth((res) => error(res, 401, "Unauthorized")), wrap(async (req, res) => {
  const { username } = req;
  res.json({ token: await getAuth().createCustomToken(username, { username }) });
}));

app.post("/add-known", requireAuth((res) => error(res, 401, "Unauthorized")), wrap(async (req, res) => {
  const sender = req.username;
  const { username } = req.body;
  if (sender === username) return error(res, 400, "Cannot add yourself");
  if (!(await getVal(`users/${username}`))) return error(res, 404, "User not found");
  await db.ref(`users/${sender}/knowns/${username}`).set(true);
  res.json({ status: 200 });
}));

app.post("/chats", requireAuth(), wrap(async (req, res) => {
  const { username } = req;
  const { partner } = req.body;
  const snap = await db.ref(`chats/${chatKey(username, partner)}`).orderByChild("date").once("value");
  if (!snap.exists()) return;
  const chats = {};
  snap.forEach((c) => { chats[c.key] = c.val(); });
  res.json({ status: 200, chats });
}));

app.get("*", (req, res) => res.sendFile(path.join(import.meta.dirname, "public", "index.html")));

if (process.env.VERCEL !== "1") app.listen(3000);
export default app;