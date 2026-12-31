import { useEffect, useMemo, useState } from "react";
import { Check, Info, Search, UserPlus } from "lucide-react";
import { api } from "../lib/store";
import { NAME_HINT, checkName, formatName, nameKey } from "../lib/names";
import { normalize } from "../lib/text";
import { SearchInput } from "./ui";

function Hint() {
  return (
    <span className="group relative inline-flex">
      <button type="button" className="text-ink-soft hover:text-ink" aria-label="Cách ghi tên"><Info size={15} /></button>
      <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-64 -translate-x-1/2 rounded-lg bg-ink px-3 py-2 text-xs leading-relaxed text-white opacity-0 shadow-lg transition group-hover:opacity-100 group-focus-within:opacity-100">
        {NAME_HINT}
      </span>
    </span>
  );
}

function NameInput({ value, onChange, onSubmit, busy, action }) {
  const err = value.trim() ? checkName(value) : "";
  const pretty = formatName(value);
  return (
    <div>
      <label className="flex items-center gap-1.5 text-sm font-semibold">Họ và tên <Hint /></label>
      <div className="mt-1.5 flex gap-2">
        <input value={value} onChange={(e) => onChange(e.target.value)} onBlur={() => !err && onChange(pretty)} onKeyDown={(e) => e.key === "Enter" && !err && value.trim() && onSubmit(pretty)}
          placeholder="Ví dụ: Nguyễn Văn An" autoComplete="name" className={`field ${err ? "!border-coral" : ""}`} />
        <button type="button" disabled={!value.trim() || !!err || busy} onClick={() => onSubmit(pretty)} className="btn btn-primary">{busy ? "Đang lưu..." : action}</button>
      </div>
      <p className={`mt-1.5 text-xs ${err ? "font-semibold text-coral" : "text-ink-soft"}`}>{err || (pretty && pretty !== value.trim() ? `Sẽ lưu là: ${pretty}` : "Ghi đúng họ tên thật, tên này dùng cho cả khoá học.")}</p>
    </div>
  );
}

/**
 * Chọn tên học sinh trước khi làm đề.
 * - Checkpoint 1 (s5): nhập tên mới → lưu vào danh sách lớp.
 * - Các buổi sau: chọn tên đã có; chưa có thì nhập mới.
 * - Học thử / thử đề: chỉ nhập tên, không lưu.
 */
export default function StudentPicker({ classId, prevId, cp, save, value, onChange }) {
  const [roster, setRoster] = useState(null);
  const [mode, setMode] = useState(cp === "s5" || !save ? "new" : "pick");
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [failed, setFailed] = useState(false);
  const memKey = `lm-me:${classId}`;

  const [turn, setTurn] = useState(0);
  const load = () => setTurn((n) => n + 1);
  useEffect(() => {
    if (!save) { setRoster([]); return; }
    setFailed(false);
    let first = true;
    return api.watchStudents(classId, (all) => {
      const list = all.filter((s) => s.name);
      setRoster(list); setFailed(false);
      if (!first) return; // các lần sau chỉ cập nhật danh sách, không đổi chỗ học sinh đang thao tác
      first = false;
      // Lớp vừa lên khoá: máy này từng chọn tên ở lớp trước thì chọn lại đúng tên đó.
      const mine = localStorage.getItem(memKey) || (prevId && localStorage.getItem(`lm-me:${prevId}`));
      const found = list.find((s) => s.id === mine);
      if (found && !value) choose(found);
      // Đã có danh sách lớp (kể cả nhập sẵn trước buổi 5) thì chọn tên luôn, chưa có thì ghi tên mới.
      setMode(list.length ? "pick" : "new");
    }, () => first && setFailed(true));
  }, [classId, save, turn]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (s) => { localStorage.setItem(memKey, s.id); onChange(s.name); setMsg(""); };
  const register = async (name) => {
    if (!save) { onChange(name); return; }
    const key = nameKey(name);
    const existing = roster?.find((s) => s.id === key);
    if (existing) { setMsg(`“${existing.name}” đã có trong danh sách lớp. Nếu là em thì bấm chọn tên bên dưới.`); setMode("pick"); setQ(existing.name); return; }
    setBusy(true);
    try {
      const s = await api.registerStudent(classId, name, key, (roster?.length || 0) + 1);
      setRoster((r) => ((r || []).some((x) => x.id === s.id) ? r : [...(r || []), s])); choose(s);
    } catch (e) {
      setMsg(e.code === "student/exists" ? "Tên này đã có trong danh sách lớp, hãy chọn tên bên dưới." : "Chưa lưu được tên, thử lại sau ít phút.");
      if (e.code === "student/exists") { setMode("pick"); load(); }
    }
    setBusy(false);
  };

  const list = useMemo(() => (roster || []).filter((s) => !q || normalize(s.name).includes(normalize(q))), [roster, q]);

  if (value) return (
    <div className="flex items-center gap-3 rounded-lg border border-mint/40 bg-mint/10 px-3 py-2.5">
      <Check size={16} className="text-mint" />
      <span className="text-sm">Làm bài với tên <b>{value}</b></span>
      <button type="button" onClick={() => { onChange(""); localStorage.removeItem(memKey); }} className="ml-auto text-xs font-semibold text-ink-soft hover:text-ink">Đổi tên</button>
    </div>
  );

  // Không đọc được danh sách thì không cho ghi tên mới, tránh một học sinh thành hai tên.
  if (failed) return (
    <div className="rounded-lg border border-line bg-white px-3 py-3 text-sm">
      <p className="font-semibold">Chưa tải được danh sách lớp.</p>
      <p className="mt-0.5 text-ink-soft">Kiểm tra mạng rồi thử lại.</p>
      <button type="button" onClick={load} className="btn btn-ghost mt-3 !py-1.5 !text-sm">Thử lại</button>
    </div>
  );

  return (
    <div className="space-y-3">
      {msg && <p className="rounded-lg bg-sun/20 px-3 py-2 text-sm">{msg}</p>}
      {mode === "new" ? (
        <>
          <NameInput value={text} onChange={setText} onSubmit={register} busy={busy} action={save ? "Lưu tên" : "Xác nhận"} />
          {save && roster?.length > 0 && <button type="button" onClick={() => setMode("pick")} className="text-xs font-semibold text-accent hover:underline">Đã có tên trong danh sách lớp? Chọn tên có sẵn</button>}
        </>
      ) : (
        <div>
          <p className="flex items-center gap-1.5 text-sm font-semibold">Chọn tên của em <Hint /></p>
          <p className="text-xs text-ink-soft">Tên có sẵn trong danh sách lớp.</p>
          <SearchInput className="mt-2" size="sm" placeholder="Tìm tên" value={q} onChange={setQ} />
          <div className="mt-2 max-h-56 overflow-y-auto rounded-lg border border-line bg-white">
            {roster === null && <p className="px-3 py-3 text-sm text-ink-soft">Đang tải danh sách...</p>}
            {list.map((s) => (
              <button key={s.id} type="button" onClick={() => choose(s)} className="flex w-full items-center gap-3 border-t border-line px-3 py-2 text-left text-sm first:border-0 hover:bg-paper">
                <span className="w-6 font-mono text-xs text-ink-soft">{String(s.order || "").padStart(2, "0")}</span>{s.name}
              </button>
            ))}
            {roster && !list.length && <p className="px-3 py-3 text-sm text-ink-soft">Không thấy tên phù hợp.</p>}
          </div>
          <button type="button" onClick={() => setMode("new")} className="mt-2 flex items-center gap-1 text-xs font-semibold text-accent hover:underline"><UserPlus size={13} /> Chưa có tên trong danh sách? Ghi tên mới</button>
        </div>
      )}
    </div>
  );
}
