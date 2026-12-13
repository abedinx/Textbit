import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getDatabase } from "firebase-admin/database"

function firebaseInit() {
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
}

firebaseInit();
const rtdb = getDatabase();

const db = {
  insert: async (path, data) => {
    const result = await rtdb.ref(path).transaction(current => {
      if (current !== null) return;
      return data;
    });
    return result.committed;
  },

  update: async (path, data) => {
    await rtdb.ref(path).update(data);
  },

  get: async (path) => {
    const result = await rtdb.ref(path).get();
    return result.exists() ? result.val() : null;
  },

  exists: async (path) => {
    const result = await rtdb.ref(path).get();
    return result.exists();
  },

  remove: async (path) => {
    await rtdb.ref(path).remove();
  },

  generateId: (path) => {
    return rtdb.ref(path).push().key;
  },

  increment: async (path, amount = 1) => {
    const result = await rtdb.ref(path).transaction(current => (current || 0) + amount);
    return result.snapshot.val();
  }
}

export default db;
