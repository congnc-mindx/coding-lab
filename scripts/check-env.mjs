// Chạy trong GitHub Actions trước khi build: báo rõ secret nào còn thiếu.
import { OPTIONAL, REQUIRED } from "./env-keys.mjs";

const missing = REQUIRED.filter((k) => !process.env[k]);
const missingOpt = OPTIONAL.filter((k) => !process.env[k]);

if (missingOpt.length) console.log(`::warning::Thiếu (tuỳ chọn): ${missingOpt.join(", ")} — nút Đồng bộ Salary Tracker sẽ không chạy.`);
if (missing.length) {
  console.log(`::error::Thiếu secret: ${missing.join(", ")}. Vào Settings → Secrets and variables → Actions để thêm, hoặc chạy "npm run github:secrets".`);
  process.exit(1);
}
console.log("✓ Đủ cấu hình Firebase.");
