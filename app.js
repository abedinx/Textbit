import "dotenv/config";
import express from "express";
import path from "path";
import { getAuth } from "firebase-admin/auth";
import argon2 from "argon2";
import crypto from "node:crypto";
import cookieParser from "cookie-parser";
import db from "./firebase.js";

const app = express();
app.use(express.json(), cookieParser(), express.urlencoded({ extended: true }));
app.use(express.static(path.join(import.meta.dirname, "public")));


const error = (res, status, msg) => res.json({ status, msg });
const invalid = (u) => u === 0 || u === 1;
const chatKey = (a, b) => [a, b].sort().join("-");
const wrap = (fn) => async (...args) => {
  try { await fn(...args); } catch { error(args[1], 500, "Internal server error"); }
};

async function newsession(res, uid) {
  const session = crypto.randomUUID();
  const expires = Date.now() + 24 * 60 * 60 * 1000;
  const data = await db.insert(`sessions/${session}`, { uid, expires });
  if (!data) return;
  res.cookie("session", session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: new Date(expires),
  });
  return data;
}

async function getsession(session) {
  const data = await db.get(`sessions/${session}`);
  if (!data) return 0;
  return data.expires < Date.now() ? 1 : data.uid;
}

const requireAuth = (fail = () => {}) => wrap(async (req, res, next) => {
  const uid = await getsession(req.cookies?.session);
  if (invalid(uid)) {
    if (uid === 1) await db.remove(`sessions/${req.cookies.session}`);
    return fail(res);
  }
  req.uid = uid;
  next();
});

app.post("/search", wrap(async (req, res) => {
  const { username } = req.body;
  const uid = await db.get(`usernames/${username}`);
  const data = username && uid && await db.get(`users/${uid}`);
  if (!data) return error(res, 404, "User not found");
  res.json({ status: 200, fullname: data.fullname, username: data.username, profile: data.profile });
}));

app.post("/signup", wrap(async (req, res) => {
  const { fullname, username, password } = req.body;
  const hashed = await argon2.hash(password);
  const uid = crypto.randomUUID();
  const data = await db.insert(`usernames/${username}`, uid);
  if (!data) return error(res, 400, "Username not available");
  await db.insert(`users/${uid}`, { username, fullname, profile: "default", password: hashed });
  if (await newsession(res, uid)) res.json({ status: 200 });
}));

app.get("/session", requireAuth((res) => error(res, 401, "No session")), wrap(async (req, res) => {
  const { uid } = req;
  const userdata = await db.get(`users/${uid}`);
  if (!userdata) return;
  const knowns = await db.get(`knowns/${uid}`);
  const knownUids = knowns ? Object.keys(knowns) : [];
  
  const users = await Promise.all(knownUids.map(knownUid => db.get(`users/${knownUid}`)));
  const knownList = users.map((user, index) => {
    if (!user) return null;
    const { password, ...safeuser } = user;
    return { uid: knownUids[index], ...safeuser };
  }).filter(Boolean);
  const { password, ...safeUserdata } = userdata;
  return res.json({ status: 200, uid, userdata:safeUserdata, knownList });
}));

app.post("/signin", wrap(async (req, res) => {
  const { username, password } = req.body;
  const uid = await db.get(`usernames/${username}`);
  const data = await db.get(`users/${uid}`);
  if (!data || !(await argon2.verify(data.password, password))) return error(res, 401, "Invalid credentials");
  if (await newsession(res, uid)) res.json({ status: 200 });
}));

app.post("/send", requireAuth(), wrap(async (req, res) => {
  const senderUid = req.uid;
  const { receiver, content } = req.body;
  const receiverUid = await db.get(`usernames/${receiver}`);
  
  const seen = senderUid === receiverUid;
  const date = Date.now();

  await db.insert(`chats/${senderUid}/${receiverUid}`, {
    content,
    date,
    seen
  });

  await db.insert(`conversations/${chatKey(senderUid, receiverUid)}`, {
    content,
    senderUid,
    date,
    seen
  });

  res.json({ status: 200 });
}));

app.get("/firebase-token", requireAuth((res) => error(res, 401, "Unauthorized")), wrap(async (req, res) => {
  const { username } = req;
  res.json({ token: await getAuth().createCustomToken(username, { username }) });
}));

app.post("/add-known", requireAuth((res) => error(res, 401, "Unauthorized")), wrap(async (req, res) => {
  const senderUid = req.uid;
  const { username } = req.body;
  const receiverUid = await db.get(`usernames/${username}`);
  if (senderUid === receiverUid) return error(res, 400, "Cannot add yourself");
  if (!senderUid || !receiverUid) return error(res, 404, "User not found");
  await db.insert(`knowns/${senderUid}`, { receiverUid:true });
  res.json({ status: 200 });
}));

app.post("/conversations", requireAuth(), wrap(async (req, res) => {
  const userUid = req.uid;
  const { partner } = req.body;
  const partnerUid = await db.get(`usernames/${partner}`);
  const data = await db.get(`conversations/${chatKey(userUid, partnerUid)}`)
  if (!data) return;
  const chats = {};
  data.forEach((c) => { chats[c.key] = c.val(); });
  res.json({ status: 200, chats });
}));

app.get("/signout", async (req, res) => {
  res.clearCookie("session", {
    path: "/",
    httpOnly: true,
    secure: true,
    sameSite: "lax"
  });
  await db.remove(`sessions/${req.cookies.session}`);
  res.redirect("/");
});

app.get("*", (req, res) => res.sendFile(path.join(import.meta.dirname, "public", "index.html")));

if (process.env.VERCEL !== "1") app.listen(3000);
export default app;