import { useCallback, useEffect, useState } from "react";

// Dữ liệu tự cập nhật. watch(cb, err) đăng ký theo dõi và trả về hàm huỷ.
// Lỗi lần đầu thì báo ở error; đã có dữ liệu rồi thì giữ dữ liệu đang hiện.
export default function useLive(watch, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let on = true;
    setState({ data: null, loading: true, error: null });
    const stop = watch(
      (data) => on && setState({ data, loading: false, error: null }),
      (error) => on && setState((s) => ({ data: s.data, loading: false, error: s.data ? null : error })),
    );
    return () => { on = false; stop(); };
  }, [...deps, turn]); // eslint-disable-line react-hooks/exhaustive-deps
  const reload = useCallback(() => setTurn((n) => n + 1), []);
  return { ...state, reload, setData: (d) => setState((s) => ({ ...s, data: typeof d === "function" ? d(s.data) : d })) };
}
