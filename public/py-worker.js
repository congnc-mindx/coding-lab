/* Chạy code Python trong trình duyệt (Pyodide), mỗi lần chạy một không gian tên riêng. */
importScripts("https://cdn.jsdelivr.net/pyodide/v0.27.2/full/pyodide.js");
let py = null;
const ready = loadPyodide().then((p) => { py = p; postMessage({ ready: true }); });

onmessage = async (e) => {
  const { id, code, stdin = [], checks = [] } = e.data;
  await ready;
  let out = "";
  const dec = new TextDecoder();
  const write = (buf) => { out += dec.decode(buf, { stream: true }); return buf.length; };
  py.setStdout({ write });
  py.setStderr({ write });
  const lines = [...stdin];
  py.setStdin({ stdin: () => (lines.length ? lines.shift() : null), autoEOF: true });
  const ns = py.globals.get("dict")();
  let error = null;
  try {
    await py.runPythonAsync(code, { globals: ns });
  } catch (err) {
    const msg = String(err && err.message || err).trim().split("\n");
    error = msg.slice(-1)[0];
  }
  try { py.runPython("import sys\nsys.stdout.flush()\nsys.stderr.flush()"); } catch (e) { /* bỏ qua */ }
  const res = [];
  for (const c of checks) {
    try { res.push(!!py.runPython(c, { globals: ns })); } catch { res.push(false); }
  }
  ns.destroy();
  postMessage({ id, out: out.slice(0, 20000), error, checks: res });
};
