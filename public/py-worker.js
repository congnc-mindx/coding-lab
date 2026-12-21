/* Chạy code Python trong trình duyệt (Pyodide), mỗi lần chạy một không gian tên riêng. */
importScripts("https://cdn.jsdelivr.net/pyodide/v0.27.2/full/pyodide.js");
let py = null;
const ready = loadPyodide().then((p) => { py = p; postMessage({ ready: true }); });

onmessage = async (e) => {
  const { id, code, stdin = [], checks = [], interactive = false, seed = 1 } = e.data;
  await ready;
  let out = "";
  const dec = new TextDecoder();
  const write = (buf) => { out += dec.decode(buf, { stream: true }); return buf.length; };
  py.setStdout({ write });
  py.setStderr({ write });
  const lines = [...stdin];
  py.setStdin({ stdin: () => (lines.length ? lines.shift() : null), autoEOF: true });
  const ns = py.globals.get("dict")();
  let error = null; let needInput = false;
  if (interactive) {
    // Chạy kiểu cửa sổ dòng lệnh: input() hết dữ liệu thì dừng lại chờ nhập, nhập xong chạy lại từ đầu
    // với cùng seed ngẫu nhiên nên kết quả trước đó giữ nguyên.
    await py.runPythonAsync(`import random as __lm_r\n__lm_r.seed(${Number(seed) || 1})\n__lm_q = ${JSON.stringify(stdin)}\nclass __LMNeed(BaseException): pass\ndef input(prompt=""):\n    print(prompt, end="", flush=True)\n    if __lm_q:\n        v = __lm_q.pop(0)\n        print(v, flush=True)\n        return v\n    raise __LMNeed()\n`, { globals: ns });
  }
  try {
    await py.runPythonAsync(code, { globals: ns });
  } catch (err) {
    const msg = String(err && err.message || err).trim().split("\n");
    if (interactive && /__LMNeed/.test(String(err && err.message || err))) needInput = true;
    else {
      // Kèm số dòng bị lỗi (trong code học sinh) để tô đỏ đúng dòng.
      const lines = [...String(err && err.message || err).matchAll(/File "<exec>", line (\d+)/g)];
      error = msg.slice(-1)[0] + (lines.length ? ` (line ${lines[lines.length - 1][1]})` : "");
    }
  }
  try { py.runPython("import sys\nsys.stdout.flush()\nsys.stderr.flush()"); } catch (e) { /* bỏ qua */ }
  const res = [];
  for (const c of checks) {
    try { res.push(!!py.runPython(c, { globals: ns })); } catch { res.push(false); }
  }
  ns.destroy();
  postMessage({ id, out: out.slice(0, 20000), error, checks: res, needInput });
};
