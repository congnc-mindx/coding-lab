// Chỉ trang quản trị tải file này, nên trang học sinh không phải tải Firebase Auth.
import { getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { app, HAS_SALARY, salaryConfig } from "./firebase";

export const auth = app ? getAuth(app) : null;
if (auth) auth.languageCode = "vi";

let salary = null;
export function getSalary() {
  if (!HAS_SALARY) return null;
  if (!salary) {
    const a = getApps().find((x) => x.name === "salary") || initializeApp(salaryConfig, "salary");
    salary = { auth: getAuth(a), db: getFirestore(a) };
  }
  return salary;
}
