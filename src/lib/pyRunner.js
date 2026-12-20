// Chạy Python bằng Web Worker; quá giờ (vòng lặp vô hạn, chờ nhập) thì dừng và tạo worker mới.
let worker = null; let seq = 0; const waiting = new Map();
let readyPromise = null;

function boot() {
  worker = new Worker(new URL("py-worker.js", document.baseURI));
  readyPromise = new Promise((res) => {
    worker.onmessage = (e) => {
      if (e.data.ready) { res(); return; }
      const w = waiting.get(e.data.id);
      if (w) { waiting.delete(e.data.id); w(e.data); }
    };
  });
  worker.onerror = () => {};
}

export function warmUp() { if (!worker) boot(); return readyPromise; }

export async function runPython(code, stdin = [], checks = [], timeoutMs = 6000, opts = {}) {
  if (!worker) boot();
  await readyPromise; // lần đầu tải Python mất vài giây
  const id = ++seq;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      waiting.delete(id); worker.terminate(); worker = null;
      resolve({ out: "", error: opts.interactive ? "Quá thời gian chạy (có thể do vòng lặp vô hạn)" : "Quá thời gian chạy (có thể do vòng lặp vô hạn hoặc thiếu dữ liệu nhập)", checks: checks.map(() => false) });
    }, timeoutMs);
    waiting.set(id, (r) => { clearTimeout(timer); resolve(r); });
    worker.postMessage({ id, code, stdin, checks, interactive: !!opts.interactive, seed: opts.seed || 1 });
  });
}
