import { getApp, getApps, initializeApp } from "firebase/app";
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";

const env = import.meta.env;

// Project RIÊNG của web: học sinh đọc, thống kê ghi vào đây.
export const hubConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

// Project salary-tracker: CHỈ đọc khi admin bấm đồng bộ.
export const salaryConfig = {
  apiKey: env.VITE_SALARY_FIREBASE_API_KEY,
  authDomain: env.VITE_SALARY_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_SALARY_FIREBASE_PROJECT_ID,
  appId: env.VITE_SALARY_FIREBASE_APP_ID,
};

export const OWNER_UID = (env.VITE_FIREBASE_OWNER_UID || "").trim();
export const SALARY_OWNER_UID = (env.VITE_SALARY_OWNER_UID || "").trim();
export const ADMIN_EMAILS = (env.VITE_ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
export const IS_DEMO = Object.values(hubConfig).some((v) => !v);
export const HAS_SALARY = !Object.values(salaryConfig).some((v) => !v) && !!SALARY_OWNER_UID;

export const app = IS_DEMO ? null : getApps().some((a) => a.name === "[DEFAULT]") ? getApp() : initializeApp(hubConfig);

// Cache Firestore trong trình duyệt: lần mở sau hiện ngay, không chờ mạng.
function makeDb() {
  if (!app) return null;
  try { return initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
  catch { return getFirestore(app); }
}
export const db = makeDb();

export function isAdminUser(user) {
  if (!user) return false;
  if (IS_DEMO) return true;
  const emailOk = !ADMIN_EMAILS.length || ADMIN_EMAILS.includes((user.email || "").toLowerCase());
  const uidOk = !OWNER_UID || user.uid === OWNER_UID;
  return emailOk && uidOk;
}
