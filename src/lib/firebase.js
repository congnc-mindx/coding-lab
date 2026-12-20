import { getApp, getApps, initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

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

// Không dùng cache nhiều tab của Firestore: khi mở cùng lúc tab học sinh (chưa đăng nhập) và tab quản trị,
// tab học sinh có thể giữ kết nối và gửi lệnh ghi của quản trị khi chưa đăng nhập → bị Rules từ chối.
// Trang học sinh đã tự lưu dữ liệu vào localStorage nên vẫn mở nhanh.
export const db = app ? getFirestore(app) : null;

export function isAdminUser(user) {
  if (!user) return false;
  if (IS_DEMO) return true;
  const emailOk = !ADMIN_EMAILS.length || ADMIN_EMAILS.includes((user.email || "").toLowerCase());
  const uidOk = !OWNER_UID || user.uid === OWNER_UID;
  return emailOk && uidOk;
}
