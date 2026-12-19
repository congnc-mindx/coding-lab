import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const env = import.meta.env;

// Project RIÊNG của Lớp Mình: học sinh đọc, thống kê ghi vào đây.
const hubConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

// Project salary-tracker: CHỈ đọc khi admin bấm đồng bộ.
const salaryConfig = {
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

let app = null;
if (!IS_DEMO) app = getApps().some((a) => a.name === "[DEFAULT]") ? getApp() : initializeApp(hubConfig);

export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
if (auth) auth.languageCode = "vi";

// App thứ hai, khởi tạo lười để trang học sinh không tải gì của salary-tracker.
let salary = null;
export function getSalary() {
  if (!HAS_SALARY) return null;
  if (!salary) {
    const a = getApps().find((x) => x.name === "salary") || initializeApp(salaryConfig, "salary");
    salary = { auth: getAuth(a), db: getFirestore(a) };
  }
  return salary;
}

export function isAdminUser(user) {
  if (!user) return false;
  if (IS_DEMO) return true;
  const emailOk = !ADMIN_EMAILS.length || ADMIN_EMAILS.includes((user.email || "").toLowerCase());
  const uidOk = !OWNER_UID || user.uid === OWNER_UID;
  return emailOk && uidOk;
}
