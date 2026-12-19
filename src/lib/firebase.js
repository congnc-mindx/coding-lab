import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const env = import.meta.env;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

export const OWNER_UID = (env.VITE_FIREBASE_OWNER_UID || "").trim();
export const ADMIN_EMAILS = (env.VITE_ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
export const IS_DEMO = Object.values(config).some((v) => !v);

let app = null;
if (!IS_DEMO) app = getApps().length ? getApp() : initializeApp(config);

export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
if (auth) auth.languageCode = "vi";

export function isAdminUser(user) {
  if (!user) return false;
  if (IS_DEMO) return true;
  const emailOk = !ADMIN_EMAILS.length || ADMIN_EMAILS.includes((user.email || "").toLowerCase());
  const uidOk = !OWNER_UID || user.uid === OWNER_UID;
  return emailOk && uidOk;
}
