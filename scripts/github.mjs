// Đưa project lên GitHub Pages bằng 1 lệnh (cần GitHub CLI: https://cli.github.com, đã "gh auth login").
//   npm run github:publish   → tạo repo (nếu chưa có), nạp secrets từ .env.local, bật Pages, push.
//   npm run github:secrets   → chỉ nạp lại secrets từ .env.local.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { ALL, REQUIRED } from "./env-keys.mjs";

const mode = process.argv[2] || "publish";
const REPO_NAME = process.env.REPO_NAME || "coding-lab";

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", shell: process.platform === "win32", ...opts });
  if (r.error) throw r.error;
  return { ok: r.status === 0, out: (r.stdout || "").trim(), err: (r.stderr || "").trim() };
}
function must(cmd, args, msg, opts) {
  const r = run(cmd, args, opts);
  if (!r.ok) { console.error(`✗ ${msg}\n${r.err || r.out}`); process.exit(1); }
  return r.out;
}
const step = (t) => console.log(`\n▸ ${t}`);

function readEnv() {
  const file = [".env.local", ".env"].find(existsSync);
  if (!file) { console.error("✗ Chưa có .env.local — copy từ .env.example rồi điền."); process.exit(1); }
  const env = {};
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  const miss = REQUIRED.filter((k) => !env[k]);
  if (miss.length) { console.error(`✗ .env.local thiếu: ${miss.join(", ")}`); process.exit(1); }
  return env;
}

function repoSlug() {
  const r = run("gh", ["repo", "view", "--json", "nameWithOwner", "-q", ".nameWithOwner"]);
  return r.ok ? r.out : null;
}

function pushSecrets(slug, env) {
  step(`Nạp secrets vào ${slug}`);
  for (const k of ALL) {
    if (!env[k]) continue;
    must("gh", ["secret", "set", k, "--repo", slug], `Không đặt được ${k}`, { input: env[k] });
    console.log(`  ✓ ${k}`);
  }
}

must("gh", ["auth", "status"], "Chưa đăng nhập GitHub CLI — chạy: gh auth login");
const env = readEnv();

if (mode === "secrets") {
  const slug = repoSlug();
  if (!slug) { console.error("✗ Thư mục này chưa gắn repo GitHub. Chạy: npm run github:publish"); process.exit(1); }
  pushSecrets(slug, env);
  console.log("\nXong. Vào tab Actions → Deploy → Run workflow để build lại.");
  process.exit(0);
}

step("Chuẩn bị git");
if (!existsSync(".git")) must("git", ["init", "-b", "main"], "git init lỗi");
run("git", ["add", "-A"]);
if (!run("git", ["diff", "--cached", "--quiet"]).ok) must("git", ["commit", "-m", "CodingLab: cập nhật"], "Commit lỗi (đã đặt git user.name/email chưa?)");
run("git", ["branch", "-M", "main"]);

let slug = repoSlug();
if (!slug) {
  step(`Tạo repo ${REPO_NAME}`);
  must("gh", ["repo", "create", REPO_NAME, "--public", "--source", ".", "--remote", "origin"], "Tạo repo lỗi (repo trùng tên? đặt REPO_NAME=ten-khac)");
  slug = repoSlug();
}

pushSecrets(slug, env);

step("Bật GitHub Pages (nguồn: GitHub Actions)");
const pages = run("gh", ["api", `repos/${slug}/pages`]);
if (!pages.ok) must("gh", ["api", "-X", "POST", `repos/${slug}/pages`, "-f", "build_type=workflow"], "Bật Pages lỗi");
else run("gh", ["api", "-X", "PUT", `repos/${slug}/pages`, "-f", "build_type=workflow"]);
console.log("  ✓ Pages = GitHub Actions");

step("Push lên main");
must("git", ["push", "-u", "origin", "main"], "Push lỗi");

const [owner, name] = slug.split("/");
const url = `https://${owner.toLowerCase()}.github.io/${name}/`;
console.log(`
✓ Đã đẩy lên. Theo dõi build: https://github.com/${slug}/actions
  Trang sẽ ở: ${url}
  Trang quản trị: ${url}#/admin

⚠ Firebase Console → Authentication → Settings → Authorized domains:
  thêm "${owner.toLowerCase()}.github.io" cho CẢ project CodingLab và project salary-tracker,
  nếu không sẽ không đăng nhập admin được.`);
