import {
  addDoc, collection, deleteDoc, deleteField, doc, getDoc, getDocs, getDocsFromServer, query, runTransaction, serverTimestamp,
  increment, limit, onSnapshot, setDoc, Timestamp, updateDoc, where, writeBatch,
} from "firebase/firestore";
import { roomLive } from "./assign";
import { db, IS_DEMO, SALARY_OWNER_UID } from "./firebase";
import { normalizeGroup } from "./constants";
import { DEFAULT_SITE, mergeSite } from "./defaults";
import { ADMIN_DEFAULTS, mapCourse } from "./salarySync";
import { identityOf, syncRosters } from "./inherit";
import { parseQuiz, stripAnswers } from "./quiz";
import { isActive, isFinished, isVisible } from "./visibility";
import { isPreview } from "./preview";

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const now = () => Date.now();

/* ---------------------------- Demo (localStorage) ---------------------------- */
const KEY = "coding-lab-demo-v1";
function loadDemo() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw) return raw;
  } catch { /* bỏ qua */ }
  return { site: DEFAULT_SITE, classes: {}, papers: {}, exams: Object.fromEntries(DEMO.DEMO_EXAMS.map((e) => [e.id, { ...e, updatedAt: now() }])), resources: {}, events: [] };
}
// Dữ liệu demo (gồm toàn bộ bộ đề có sẵn) chỉ tải khi chạy chế độ demo, để web thật không phải tải nó.
let DEMO = null;
let demo = null;
const demoReady = IS_DEMO ? import("./demo").then((m) => { DEMO = m; demo = loadDemo(); }) : null;
const saveDemo = () => { try { localStorage.setItem(KEY, JSON.stringify(demo)); } catch { /* đầy bộ nhớ */ } };
const wait = (v) => new Promise((r) => setTimeout(() => r(structuredClone(v)), 60));

// Chép học sinh sang lớp mới (xem fireApi.inheritStudents).
function demoInherit({ targetId, sourceId, students, skip = [], official, startOrder = 0 }) {
  const cls = demo.classes[targetId];
  if (!cls) return Promise.reject(Object.assign(new Error("Không còn lớp"), { code: "class/missing" }));
  demo.students ||= {}; const list = (demo.students[targetId] ||= {});
  const added = []; const existed = [];
  students.forEach((s, i) => {
    if (list[s.id]?.name) { existed.push(list[s.id]); return; }
    list[s.id] = { ...(list[s.id] || {}), id: s.id, ...identityOf(s, startOrder + i + 1), createdAt: now() }; added.push(list[s.id]);
  });
  const patch = inheritPatch(cls, { sourceId, students, skip, official });
  Object.assign(cls, patch); saveDemo();
  return wait({ added, existed, patch });
}

const demoApi = {
  getSite: () => wait(mergeSite(demo.site)),
  saveSite: (site) => { demo.site = site; saveDemo(); return wait(true); },
  listPublicClasses: () => wait(Object.values(demo.classes).map(fixClass).filter(isVisible)),
  getPublicClass: (id) => wait(isVisible(demo.classes[id]) ? demo.classes[id] : null),
  resolveClass: (id) => followNext(demo.classes[id] ? fixClass(demo.classes[id]) : null, (x) => (demo.classes[x] ? fixClass(demo.classes[x]) : null)).then(wait),
  findClassByCode: (code) => wait(Object.values(demo.classes).map(fixClass).filter((c) => c.code === code && !c.hidden).sort((a, b) => isVisible(b) - isVisible(a))[0] || null)
    .then((c) => followNext(c, (x) => (demo.classes[x] ? fixClass(demo.classes[x]) : null))),
  setStudentScore: (classId, key, cp, score) => { const s = demo.students?.[classId]?.[key]; if (s) { s.scores = { ...(s.scores || {}), [cp]: score }; saveDemo(); } return wait(true); },
  setTeamPapers: (classId, list) => { list.forEach(({ teamId, exam, meta }) => { if (exam) demo.papers[`${classId}/s14-${teamId}`] = paperOf(exam, false, meta); else delete demo.papers[`${classId}/s14-${teamId}`]; }); saveDemo(); return wait(true); },
  getPaper: (classId, cp) => { demo = loadDemo(); const p = demo.papers[`${classId}/${cp}`]; return wait(p && roomLive(demo.rooms?.[`${classId}/${baseOf(cp)}`]) ? p : null); },
  // Phòng chờ làm bài (demo: đọc lại localStorage định kỳ để giả lập cập nhật trực tiếp).
  watchRoom: (classId, cp, cb) => poll(() => demo.rooms?.[`${classId}/${baseOf(cp)}`] || null, cb),
  watchLobby: (classId, cp, cb) => poll(() => Object.entries(demo.lobby || {}).filter(([k, v]) => k.startsWith(`${classId}/`) && v.checkpoint === baseOf(cp)).map(([, v]) => v), cb),
  joinLobby: (classId, cp, key, name) => { demo = loadDemo(); demo.lobby ||= {}; demo.lobby[`${classId}/${key}_${baseOf(cp)}`] = { key, name, checkpoint: baseOf(cp), at: now() }; saveDemo(); return wait(true); },
  startRoom: (classId, cp, minutes) => { demo = loadDemo(); demo.rooms ||= {}; const t = now(); demo.rooms[`${classId}/${cp}`] = { startedAt: t, until: t + roomMinutes(minutes) * 60000 }; saveDemo(); return wait(true); },
  resetRoom: (classId, cp) => { demo = loadDemo(); delete demo.rooms?.[`${classId}/${cp}`]; Object.keys(demo.lobby || {}).filter((k) => k.startsWith(`${classId}/`) && demo.lobby[k].checkpoint === cp).forEach((k) => delete demo.lobby[k]); saveDemo(); return wait(true); },
  listResources: () => wait(Object.values(demo.resources)),
  getPresets: () => wait(demo.presets || {}),
  savePresets: (byCode) => { demo.presets = byCode; saveDemo(); return wait(true); },
  getMessages: () => wait(demo.messages || null),
  saveMessages: (list) => { demo.messages = list; saveDemo(); return wait(true); },
  addFeedback: (f) => { demo.feedback ||= {}; const id = uid(); demo.feedback[id] = { ...f, id, status: "open", at: now() }; saveDemo(); return wait(id); },
  watchFeedback: (cb) => poll(() => Object.values(demo.feedback || {}).sort((a, b) => b.at - a.at), cb),
  setFeedbackStatus: (id, status) => { if (demo.feedback?.[id]) demo.feedback[id].status = status; saveDemo(); return wait(true); },
  deleteFeedback: (id) => { delete demo.feedback?.[id]; saveDemo(); return wait(true); },
  logAsk: (q, ai) => { demo.asks ||= {}; const id = uid(); demo.asks[id] = { id, q, ai, at: now() }; saveDemo(); return wait(true); },
  listAsks: () => wait(Object.values(demo.asks || {}).sort((a, b) => b.at - a.at)),
  deleteAsks: (ids) => { ids.forEach((id) => delete demo.asks?.[id]); saveDemo(); return wait(true); },
  getClassRaw: (id) => wait(demo.classes[id] ? fixClass(demo.classes[id]) : null),
  getPaperRaw: (classId, cp) => wait(demo.papers[`${classId}/${cp}`] || null),
  getExam: (id) => wait(demo.exams[id] || null),
  // Theo dõi thay đổi (demo: đọc lại localStorage định kỳ).
  watchClass: (id, cb) => poll(() => (demo.classes[id] ? fixClass(demo.classes[id]) : null), cb),
  watchStudents: (classId, cb) => poll(() => sortStudents(Object.values(demo.students?.[classId] || {})), cb),
  watchPublic: (cb) => poll(() => ({ site: mergeSite(demo.site), resources: Object.values(demo.resources || {}), presets: demo.presets || {} }), cb),
  watchSubmissions: (classId, cb) => poll(() => Object.entries(demo.subs || {}).filter(([k]) => k.startsWith(`${classId}/`)).map(([, v]) => v), cb),
  watchTrialSubs: (cb) => poll(() => Object.values(demo.trialSubs || {}), cb),
  watchComplaints: (cb) => poll(() => Object.values(demo.complaints || {}).sort((a, b) => b.at - a.at), cb),
  watchComplaint: (id, cb) => poll(() => demo.complaints?.[id] || null, cb),
  listStudents: (classId) => wait(sortStudents(Object.values(demo.students?.[classId] || {}))),
  registerStudent: (classId, name, key, order) => {
    demo.students ||= {}; demo.students[classId] ||= {};
    if (demo.students[classId][key]) return Promise.reject(Object.assign(new Error("exists"), { code: "student/exists" }));
    demo.students[classId][key] = { id: key, name, nameKey: key, order, createdAt: now() }; saveDemo(); return wait(demo.students[classId][key]);
  },
  submitExam: (classId, sub) => {
    demo.subs ||= {}; const k = `${classId}/${sub.studentKey}_${sub.checkpoint}`;
    if (demo.subs[k]) return Promise.reject(Object.assign(new Error("exists"), { code: "submit/exists" }));
    demo.subs[k] = { ...sub, id: `${sub.studentKey}_${sub.checkpoint}`, submittedAt: now() }; saveDemo(); return wait(true);
  },
  listSubmissions: (classId) => wait(Object.entries(demo.subs || {}).filter(([k]) => k.startsWith(`${classId}/`)).map(([, v]) => v)),
  saveGrade: (classId, subId, grade) => { const k = `${classId}/${subId}`; if (demo.subs?.[k]) demo.subs[k].grade = grade; saveDemo(); return wait(true); },
  deleteSubmission: (classId, subId) => { delete demo.subs?.[`${classId}/${subId}`]; saveDemo(); return wait(true); },
  reportLeave: (classId, cp, studentKey, count) => { demo.flags ||= {}; demo.flags[`${classId}/${studentKey}_${cp}`] = { studentKey, checkpoint: cp, count, at: now() }; saveDemo(); return Promise.resolve(); },
  listLeaves: (classId) => wait(Object.entries(demo.flags || {}).filter(([k]) => k.startsWith(`${classId}/`)).map(([, v]) => v)),
  saveStudents: (classId, rows, removed) => {
    demo.students ||= {}; demo.students[classId] ||= {};
    removed.forEach((id) => delete demo.students[classId][id]);
    rows.forEach((r) => { demo.students[classId][r.id] = { ...(demo.students[classId][r.id] || {}), ...r }; });
    const cls = demo.classes[classId]; const rosterSkip = skipAfterSave(cls?.rosterSkip, rows, removed);
    if (cls) cls.rosterSkip = rosterSkip;
    saveDemo(); return wait({ rosterSkip });
  },
  inheritStudents: demoInherit,
  setStudentProject: (classId, id, patch) => {
    demo = loadDemo(); const s = demo.students?.[classId]?.[id];
    if (!demo.classes[classId]?.slidesOpen || !s) return Promise.reject(Object.assign(new Error("closed"), { code: "slides/closed" }));
    Object.assign(s, patch); saveDemo(); return wait(true);
  },
  logEvent: (type, classId = "", checkpoint = "") => { demo.events.push({ id: uid(), type, classId, checkpoint, at: now() }); demo.events = demo.events.slice(-3000); saveDemo(); return Promise.resolve(); },

  listAllClasses: () => wait(Object.values(demo.classes).map(fixClass)),
  saveClass: (id, patch) => { demo.classes[id] = { ...(demo.classes[id] || {}), ...patch, id, updatedAt: now() }; saveDemo(); return wait(demo.classes[id]); },
  bulkUpdateClasses: (ids, patch) => { ids.forEach((id) => { if (demo.classes[id]) demo.classes[id] = { ...demo.classes[id], ...patch, updatedAt: now() }; }); saveDemo(); return wait(true); },
  deleteClass: (id) => { delete demo.classes[id]; Object.keys(demo.papers).filter((k) => k.startsWith(`${id}/`)).forEach((k) => delete demo.papers[k]); saveDemo(); return wait(true); },
  setAssignment: (classId, cp, exam, open, meta = {}) => {
    const cls = demo.classes[classId];
    if (!cls) return wait(false);
    cls.assignments = { ...(cls.assignments || {}) };
    if (!exam) { if (meta.mode === "none") cls.assignments[cp] = { mode: "none" }; else delete cls.assignments[cp]; delete demo.papers[`${classId}/${cp}`]; }
    else {
      cls.assignments[cp] = { examId: exam.id, open: !!open, mode: meta.mode || "auto", openAt: meta.openAt || null, closeAt: meta.closeAt || null, ver: exam.updatedAt || 0, pv: meta.pv || 0, info: infoOf(exam) };
      demo.papers[`${classId}/${cp}`] = paperOf(exam, open, meta);
    }
    cls.updatedAt = now(); saveDemo(); return wait(cls);
  },
  listExams: () => wait(Object.values(demo.exams)),
  saveExam: (exam) => {
    const id = exam.id || uid();
    demo.exams[id] = { ...exam, id, updatedAt: now() };
    Object.values(demo.classes).forEach((c) => Object.entries(c.assignments || {}).forEach(([cp, a]) => {
      if (a.examId === id) demo.papers[`${c.id}/${cp}`] = paperOf(demo.exams[id], a.open, a);
    }));
    demo.trialPapers ||= {};
    if (demo.exams[id].checkpoint === "trial") demo.trialPapers[id] = trialPaperOf(demo.exams[id]); else delete demo.trialPapers[id];
    saveDemo(); return wait(demo.exams[id]);
  },
  deleteExam: (id) => { delete demo.exams[id]; delete demo.trialPapers?.[id]; saveDemo(); return wait(true); },
  listTrialPapers: () => { demo.trialPapers ||= Object.fromEntries(Object.values(demo.exams).filter((e) => e.checkpoint === "trial").map((e) => [e.id, trialPaperOf(e)])); return wait(Object.values(demo.trialPapers)); },
  getTrialPaper: (id) => { const e = demo.exams[id]; return wait(e && e.checkpoint === "trial" ? trialPaperOf(e) : null); },
  submitTrial: (sub) => { demo.trialSubs ||= {}; const id = uid(); demo.trialSubs[id] = { ...sub, id, submittedAt: now() }; saveDemo(); return wait(id); },
  listTrialSubs: () => wait(Object.values(demo.trialSubs || {})),
  saveTrialGrade: (id, grade) => { if (demo.trialSubs?.[id]) demo.trialSubs[id].grade = grade; saveDemo(); return wait(true); },
  deleteTrialSub: (id) => { delete demo.trialSubs?.[id]; saveDemo(); return wait(true); },
  addComplaint: (c) => { demo.complaints ||= {}; const id = uid(); demo.complaints[id] = { ...c, id, status: "open", at: now() }; saveDemo(); return wait(id); },
  getComplaint: (id) => wait(demo.complaints?.[id] || null),
  listComplaints: () => wait(Object.values(demo.complaints || {}).sort((a, b) => b.at - a.at)),
  resolveComplaint: (id, patch) => { if (demo.complaints?.[id]) Object.assign(demo.complaints[id], patch, { resolvedAt: now() }); saveDemo(); return wait(true); },
  getTrialStats: (id) => wait(demo.trialStats?.[id] || { n: 0, b: {} }),
  addTrialStat: (id, bucket) => { demo.trialStats ||= {}; const s = (demo.trialStats[id] ||= { n: 0, b: {} }); s.n++; s.b[bucket] = (s.b[bucket] || 0) + 1; saveDemo(); return wait(true); },
  saveResource: (r) => { const id = r.id || uid(); demo.resources[id] = { ...r, id }; saveDemo(); return wait(demo.resources[id]); },
  deleteResource: (id) => { delete demo.resources[id]; saveDemo(); return wait(true); },
  listEvents: (days = 30) => { const from = now() - days * 86400000; return wait(demo.events.filter((e) => e.at >= from)); },
  syncFromSalary: async () => {
    const { classes, ...r } = await mergeCourses(DEMO.DEMO_COURSES, null, Object.values(demo.classes), (id, data) => { demo.classes[id] = { ...(demo.classes[id] || {}), ...data, id }; });
    saveDemo();
    return wait({ ...r, inherit: await syncRosters(classes, { list: demoApi.listStudents, inherit: demoInherit }) });
  },
  resetDemo: () => { localStorage.removeItem(KEY); demo = loadDemo(); return wait(true); },
};

// Thông tin công khai của đề (hiện ở phòng chờ trước khi giáo viên bấm bắt đầu).
function infoOf(exam) {
  const q = parseQuiz(exam.content || "");
  const qs = q?.questions || [];
  const nChoice = qs.filter((x) => x.type === "choice").length;
  return { title: exam.title || "", durationMin: Number(exam.durationMin) || 0, nChoice, nOther: qs.length - nChoice, total: q?.total || qs.reduce((t, x) => t + (x.points || 1), 0), group: exam.group || "" };
}

function paperOf(exam, open, meta = {}) {
  return {
    examId: exam.id, open: !!open, openAt: meta.openAt || null, closeAt: meta.closeAt || null, title: exam.title || "", content: stripAnswers(exam.content || ""),
    attachmentUrl: exam.attachmentUrl || "", durationMin: Number(exam.durationMin) || 0, key: hideKey(exam.content || ""), levels: exam.levels || null,
    group: exam.group || "", level: exam.level || "", checkpoint: exam.checkpoint || "", updatedAt: now(),
  };
}

async function mergeCourses(courses, catalog, existing, save, holidays = []) {
  const byId = new Map(existing.map((c) => [c.id, c]));
  const write = async (id, data) => { byId.set(id, { ...(byId.get(id) || {}), ...data, id }); await save(id, data); };
  let added = 0; let updated = 0;
  const valid = courses.filter((c) => c?.id && c.code);
  for (const course of valid) {
    const id = encodeURIComponent(course.id);
    const mapped = { ...mapCourse(course, catalog, holidays), syncedAt: now() };
    if (byId.has(id)) { updated++; await write(id, mapped); }
    else { added++; await write(id, { ...ADMIN_DEFAULTS, ...mapped, createdAt: now() }); }
  }
  // Nối lớp cũ → lớp lên khoá, để link/dấu trang lớp cũ tự chuyển sang lớp mới.
  const nextOf = new Map();
  for (const course of valid) {
    const to = encodeURIComponent(course.id); const from = byId.get(to).previousId;
    if (from && from !== to && byId.has(from)) nextOf.set(from, [...(nextOf.get(from) || []), to]);
  }
  for (const [from, list] of nextOf) if (!list.includes(byId.get(from).nextId)) await write(from, { nextId: list[0] });
  // Salary Tracker đã đổi lớp trước của lớp kế tiếp: bỏ liên kết cũ để không chuyển học sinh sang nhầm lớp.
  const synced = new Set(valid.map((c) => encodeURIComponent(c.id)));
  for (const c of [...byId.values()]) if (c.nextId && synced.has(c.nextId) && byId.get(c.nextId).previousId !== c.id) await write(c.id, { nextId: "" });
  return { added, updated, total: courses.length, classes: [...byId.values()] };
}

// Học sinh giáo viên đã bỏ khỏi lớp (rosterSkip) không được tự thêm lại khi đồng bộ; thêm lại bằng tay thì gỡ khỏi danh sách này.
function skipAfterSave(skip = [], rows, removed) {
  const back = new Set(rows.map((r) => r.id));
  return [...new Set([...skip, ...removed])].filter((id) => !back.has(id));
}
// official: nguồn là lớp trước theo Salary Tracker. Khi đó ghi dấu đã kế thừa và các em không chọn.
// Kế thừa thủ công từ lớp khác không đụng tới quan hệ previousId / nextId.
function inheritPatch(cls, { sourceId, students, skip, official }) {
  const rosterSkip = skipAfterSave(cls.rosterSkip, students, official ? skip : []);
  return official ? { rosterSkip, inheritedFrom: { ...(cls.inheritedFrom || {}), [sourceId]: now() } } : { rosterSkip };
}

/* --------------------------------- Firestore --------------------------------- */
const snap = (s) => fixClass({ id: s.id, ...s.data() });
function fixClass(c) { return c && c.group ? { ...c, group: normalizeGroup(c.group) } : c; }
const toMs = (v) => (v?.toMillis ? v.toMillis() : v);
// Lớp bị ẩn (Rules từ chối) coi như không có; mất mạng thì báo lỗi, không nhầm thành "không tìm thấy lớp".
async function readClass(id) {
  try { const s = await getDoc(doc(db, "hubClasses", id)); return s.exists() ? snap(s) : null; }
  catch (e) { if (e.code === "permission-denied") return null; throw e; }
}
// Firestore tự chờ mạng rất lâu; quá thời gian thì báo để giao diện không bị treo.
const inTime = (p, ms = 20000) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(Object.assign(new Error("Quá thời gian chờ"), { code: "roster/timeout" })), ms); })]).finally(() => clearTimeout(t)); };

// Theo dõi trực tiếp: gọi cb mỗi khi dữ liệu trên máy chủ đổi. Lần đầu phải là dữ liệu từ máy chủ,
// để mất mạng không bị hiểu thành "chưa có gì"; quá lâu chưa có thì gọi err.
function live(ref, read, cb, err = () => {}, ms = 20000) {
  let got = false;
  const t = setTimeout(() => !got && err(Object.assign(new Error("Quá thời gian chờ"), { code: "roster/timeout" })), ms);
  const stop = onSnapshot(ref, { includeMetadataChanges: true }, (s) => {
    if (!got && s.metadata.fromCache) return;
    if (got && (s.docChanges ? !s.docChanges().length : s.metadata.fromCache)) return;
    got = true; clearTimeout(t); cb(read(s));
  }, (e) => { clearTimeout(t); err(e); });
  return () => { clearTimeout(t); stop(); };
}
const readDocs = (time) => (s) => s.docs.map((d) => { const x = d.data({ serverTimestamps: "estimate" }); return { id: d.id, ...x, [time]: toMs(x[time]) }; });
const byNewest = (l) => l.sort((a, b) => (b.at || 0) - (a.at || 0));

const fireApi = {
  watchClass: (id, cb, err) => live(doc(db, "hubClasses", id), (s) => (s.exists() ? snap(s) : null), cb, err),
  watchStudents: (classId, cb, err) => live(collection(db, "hubClasses", classId, "students"), (s) => sortStudents(readDocs("createdAt")(s)), cb, err),
  // Nội dung trang, link theo mã lớp và tài nguyên: gọi cb khi đã có đủ cả ba, sau đó mỗi lần một phần thay đổi.
  watchPublic(cb, err) {
    const now = {};
    const put = (k) => (v) => { now[k] = v; if (now.site && now.presets && now.resources) cb({ ...now }); };
    const stops = [
      live(doc(db, "hubSite", "main"), (s) => mergeSite(s.exists() ? s.data() : null), put("site"), err),
      live(doc(db, "hubSite", "presets"), (s) => (s.exists() ? s.data().byCode || {} : {}), put("presets"), err),
      live(collection(db, "hubResources"), (s) => s.docs.map(snap), put("resources"), err),
    ];
    return () => stops.forEach((f) => f());
  },
  watchSubmissions: (classId, cb, err) => live(collection(db, "hubClasses", classId, "submissions"), readDocs("submittedAt"), cb, err),
  watchTrialSubs: (cb, err) => live(collection(db, "hubTrialSubs"), readDocs("submittedAt"), cb, err),
  watchComplaints: (cb, err) => live(collection(db, "hubComplaints"), (s) => byNewest(readDocs("at")(s)), cb, err),
  watchComplaint: (id, cb, err) => live(doc(db, "hubComplaints", id), (s) => (s.exists() ? { id: s.id, ...s.data() } : null), cb, err),
  async getSite() { const s = await getDoc(doc(db, "hubSite", "main")); return mergeSite(s.exists() ? s.data() : null); },
  async saveSite(site) { await setDoc(doc(db, "hubSite", "main"), clean(site)); return true; },
  async listPublicClasses() { const s = await getDocs(query(collection(db, "hubClasses"), where("hidden", "==", false))); return s.docs.map(snap).filter(isVisible); },
  async getPublicClass(id) {
    try { const s = await getDoc(doc(db, "hubClasses", id)); return s.exists() && isVisible(snap(s)) ? snap(s) : null; } catch { return null; }
  },
  // Như getPublicClass nhưng lớp đã kết thúc và có lớp lên khoá thì trả về lớp mới.
  async resolveClass(id) { return followNext(await readClass(id), readClass); },
  // Tìm lớp theo đúng mã (không liệt kê các lớp khác).
  async findClassByCode(code) {
    const s = await getDocsFromServer(query(collection(db, "hubClasses"), where("hidden", "==", false), where("code", "==", code), limit(1)));
    return followNext(s.docs[0] ? snap(s.docs[0]) : null, readClass);
  },
  // Điểm (thang 10) hiện ở bảng xếp hạng trang lớp.
  async setStudentScore(classId, key, cp, score) { try { await setDoc(doc(db, "hubClasses", classId, "students", key), { scores: { [cp]: score } }, { merge: true }); } catch { /* quản trị đồng bộ sau */ } return true; },
  async setTeamPapers(classId, list) {
    const b = writeBatch(db);
    list.forEach(({ teamId, exam, meta }) => { const ref = doc(db, "hubClasses", classId, "papers", `s14-${teamId}`); if (exam) b.set(ref, withTs(paperOf(exam, false, meta))); else b.delete(ref); });
    await b.commit(); return true;
  },
  // Học sinh chỉ đọc được đề sau khi quản trị bấm Bắt đầu (Rules kiểm tra phòng làm bài).
  async getPaper(classId, cp) {
    try { const s = await getDoc(doc(db, "hubClasses", classId, "papers", cp)); return s.exists() ? unTs(s.data()) : null; } catch { return null; }
  },
  watchRoom(classId, cp, cb) {
    return onSnapshot(doc(db, "hubClasses", classId, "rooms", baseOf(cp)), (s) => { const d = s.exists() ? s.data({ serverTimestamps: "estimate" }) : null; cb(d ? { startedAt: toMs(d.startedAt), until: toMs(d.until) } : null); }, () => cb(null));
  },
  watchLobby(classId, cp, cb) {
    return onSnapshot(query(collection(db, "hubClasses", classId, "lobby"), where("checkpoint", "==", baseOf(cp))), (s) => cb(s.docs.map((d) => ({ ...d.data(), at: toMs(d.data({ serverTimestamps: "estimate" }).at) }))), () => cb([]));
  },
  async joinLobby(classId, cp, key, name) {
    try { await setDoc(doc(db, "hubClasses", classId, "lobby", `${key}_${baseOf(cp)}`), { key, name, checkpoint: baseOf(cp), at: serverTimestamp() }); } catch { /* vẫn chờ được */ }
    return true;
  },
  async startRoom(classId, cp, minutes) {
    await setDoc(doc(db, "hubClasses", classId, "rooms", cp), { startedAt: serverTimestamp(), until: Timestamp.fromMillis(Date.now() + roomMinutes(minutes) * 60000) }); return true;
  },
  async resetRoom(classId, cp) {
    const s = await getDocs(query(collection(db, "hubClasses", classId, "lobby"), where("checkpoint", "==", cp)));
    const b = writeBatch(db); b.delete(doc(db, "hubClasses", classId, "rooms", cp)); s.docs.forEach((d) => b.delete(d.ref)); await b.commit(); return true;
  },
  async listResources() { const s = await getDocs(collection(db, "hubResources")); return s.docs.map(snap); },
  async getPresets() { try { const s = await getDoc(doc(db, "hubSite", "presets")); return s.exists() ? s.data().byCode || {} : {}; } catch { return {}; } },
  async savePresets(byCode) { await setDoc(doc(db, "hubSite", "presets"), { byCode: clean(byCode) }); return true; },
  // Mẫu tin nhắn soạn sẵn của trang quản trị (null = chưa sửa, dùng mẫu mặc định).
  async getMessages() { const s = await getDoc(doc(db, "hubSite", "messages")); return s.exists() ? s.data().list || null : null; },
  async saveMessages(list) { await setDoc(doc(db, "hubSite", "messages"), { list: clean(list) }); return true; },
  // Câu hỏi mục Trợ giúp chưa có câu soạn sẵn (đã bỏ thông tin cá nhân), để quản trị bổ sung vào Hỏi đáp.
  async addFeedback({ kind, text, page }) { const ref = await addDoc(collection(db, "hubFeedback"), { kind, text, page, status: "open", at: serverTimestamp() }); return ref.id; },
  watchFeedback: (cb, err) => live(collection(db, "hubFeedback"), (s) => byNewest(readDocs("at")(s)), cb, err),
  async setFeedbackStatus(id, status) { await updateDoc(doc(db, "hubFeedback", id), { status }); return true; },
  async deleteFeedback(id) { await deleteDoc(doc(db, "hubFeedback", id)); return true; },
  async logAsk(q, ai) { try { await addDoc(collection(db, "hubAsks"), { q: String(q).slice(0, 200), ai: !!ai, at: serverTimestamp() }); } catch { /* không chặn học sinh */ } return true; },
  async listAsks() { const s = await getDocs(query(collection(db, "hubAsks"), limit(300))); return s.docs.map((d) => ({ id: d.id, ...d.data(), at: toMs(d.data().at) })).sort((a, b) => b.at - a.at); },
  async deleteAsks(ids) { const b = writeBatch(db); ids.forEach((id) => b.delete(doc(db, "hubAsks", id))); await b.commit(); return true; },
  async getClassRaw(id) { try { const s = await getDoc(doc(db, "hubClasses", id)); return s.exists() ? snap(s) : null; } catch { return null; } },
  async getPaperRaw(classId, cp) { try { const s = await getDoc(doc(db, "hubClasses", classId, "papers", cp)); return s.exists() ? unTs(s.data()) : null; } catch { return null; } },
  // Đọc thẳng từ máy chủ và báo lỗi khi đọc hỏng, để không nhầm "đọc lỗi" với "lớp chưa có học sinh".
  async listStudents(classId) { const s = await inTime(getDocsFromServer(collection(db, "hubClasses", classId, "students"))); return sortStudents(s.docs.map((d) => ({ id: d.id, ...d.data(), createdAt: toMs(d.data().createdAt) }))); },
  async registerStudent(classId, name, key, order) {
    try { await setDoc(doc(db, "hubClasses", classId, "students", key), { name, nameKey: key, order, createdAt: serverTimestamp() }); return { id: key, name, order }; }
    catch (e) { if (e.code === "permission-denied") e.code = "student/exists"; throw e; }
  },
  async submitExam(classId, sub) {
    try { await setDoc(doc(db, "hubClasses", classId, "submissions", `${sub.studentKey}_${sub.checkpoint}`), { ...clean(sub), submittedAt: serverTimestamp() }); return true; }
    catch (e) { if (e.code === "permission-denied") e.code = "submit/exists"; throw e; }
  },
  async listSubmissions(classId) { const s = await getDocs(collection(db, "hubClasses", classId, "submissions")); return s.docs.map((d) => ({ id: d.id, ...d.data(), submittedAt: toMs(d.data().submittedAt) })); },
  async saveGrade(classId, subId, grade) { await setDoc(doc(db, "hubClasses", classId, "submissions", subId), { grade: clean(grade) }, { merge: true }); return true; },
  async deleteSubmission(classId, subId) { await deleteDoc(doc(db, "hubClasses", classId, "submissions", subId)); return true; },
  async reportLeave(classId, cp, studentKey, count) {
    try { await setDoc(doc(db, "hubClasses", classId, "flags", `${studentKey}_${cp}`), { studentKey, checkpoint: cp, count, at: serverTimestamp() }); } catch { /* không chặn học sinh */ }
  },
  async listLeaves(classId) { try { const s = await getDocs(collection(db, "hubClasses", classId, "flags")); return s.docs.map((d) => d.data()); } catch { return []; } },
  async saveStudents(classId, rows, removed) {
    const ref = doc(db, "hubClasses", classId);
    return inTime(runTransaction(db, async (tx) => {
      const cls = await tx.get(ref);
      const rosterSkip = skipAfterSave(cls.data()?.rosterSkip, rows, removed);
      removed.forEach((id) => tx.delete(doc(ref, "students", id)));
      rows.forEach((r) => { const { id, createdAt, ...data } = r; tx.set(doc(ref, "students", id), clean(data), { merge: true }); });
      if (cls.exists()) tx.set(ref, { rosterSkip }, { merge: true });
      return { rosterSkip };
    }));
  },
  // Học sinh tự gửi dự án: patch chỉ gồm các ô vừa đổi trong product, slidesUrl, productUrl.
  // Rules chỉ cho ghi khi lớp đang mở (slidesOpen), link slides là Canva, link sản phẩm là https.
  async setStudentProject(classId, id, patch) { await inTime(updateDoc(doc(db, "hubClasses", classId, "students", id), patch)); return true; },
  // Chép học sinh sang lớp mới trong một giao dịch: em nào đã có ở lớp mới (kể cả vừa tự ghi tên) thì giữ nguyên.
  // Chỉ ghi tên và thứ tự; lớp cũ không bị sửa.
  async inheritStudents({ targetId, sourceId, students, skip = [], official, startOrder = 0 }) {
    const ref = doc(db, "hubClasses", targetId);
    return inTime(runTransaction(db, async (tx) => {
      const [cls, ...docs] = await Promise.all([tx.get(ref), ...students.map((s) => tx.get(doc(ref, "students", s.id)))]);
      if (!cls.exists()) throw Object.assign(new Error("Không còn lớp"), { code: "class/missing" });
      const added = []; const existed = [];
      students.forEach((s, i) => {
        if (docs[i].data()?.name) { existed.push({ id: s.id, ...docs[i].data() }); return; }
        const row = identityOf(s, startOrder + i + 1);
        tx.set(docs[i].ref, { ...row, createdAt: serverTimestamp() }, { merge: true }); added.push({ id: s.id, ...row });
      });
      const patch = inheritPatch(cls.data(), { sourceId, students, skip, official });
      tx.set(ref, patch, { merge: true });
      return { added, existed, patch };
    }));
  },
  async getExam(id) { try { const s = await getDoc(doc(db, "hubExams", id)); return s.exists() ? { id: s.id, ...s.data() } : null; } catch { return null; } },
  async logEvent(type, classId = "", checkpoint = "") {
    try { await addDoc(collection(db, "hubEvents"), { type, classId: String(classId).slice(0, 110), checkpoint: String(checkpoint).slice(0, 18), at: serverTimestamp() }); } catch { /* không chặn học sinh */ }
  },

  async listAllClasses() { const s = await getDocs(collection(db, "hubClasses")); return s.docs.map(snap); },
  async saveClass(id, patch) { await setDoc(doc(db, "hubClasses", id), clean({ ...patch, updatedAt: now() }), { merge: true }); return { id, ...patch }; },
  async bulkUpdateClasses(ids, patch) {
    for (let i = 0; i < ids.length; i += 400) {
      const b = writeBatch(db);
      ids.slice(i, i + 400).forEach((id) => b.set(doc(db, "hubClasses", id), clean({ ...patch, updatedAt: now() }), { merge: true }));
      await b.commit();
    }
    return true;
  },
  async deleteClass(id) {
    const b = writeBatch(db);
    ["s5", "s9", "s14", "trial"].forEach((cp) => b.delete(doc(db, "hubClasses", id, "papers", cp)));
    b.delete(doc(db, "hubClasses", id));
    await b.commit(); return true;
  },
  async setAssignment(classId, cp, exam, open, meta = {}) {
    const b = writeBatch(db);
    const cRef = doc(db, "hubClasses", classId);
    const pRef = doc(db, "hubClasses", classId, "papers", cp);
    if (!exam) { b.set(cRef, { assignments: { [cp]: meta.mode === "none" ? { mode: "none" } : deleteField() }, updatedAt: now() }, { merge: true }); b.delete(pRef); }
    else {
      const a = { examId: exam.id, open: !!open, mode: meta.mode || "auto", openAt: meta.openAt || null, closeAt: meta.closeAt || null, ver: exam.updatedAt || 0, pv: meta.pv || 0, info: infoOf(exam) };
      b.set(cRef, { assignments: { [cp]: a }, updatedAt: now() }, { merge: true });
      b.set(pRef, withTs(paperOf(exam, open, meta)));
    }
    await b.commit(); return true;
  },
  async listExams() { const s = await getDocs(collection(db, "hubExams")); return s.docs.map(snap); },
  async saveExam(exam, classes = []) {
    const id = exam.id || doc(collection(db, "hubExams")).id;
    const data = clean({ ...exam, id, updatedAt: now() });
    const b = writeBatch(db);
    b.set(doc(db, "hubExams", id), data);
    classes.forEach((c) => Object.entries(c.assignments || {}).forEach(([cp, a]) => {
      if (a?.examId === id) b.set(doc(db, "hubClasses", c.id, "papers", cp), withTs(paperOf(data, a.open, a)));
    }));
    if (data.checkpoint === "trial") b.set(doc(db, "hubTrialPapers", id), trialPaperOf(data)); else b.delete(doc(db, "hubTrialPapers", id));
    await b.commit(); return data;
  },
  async deleteExam(id) { const b = writeBatch(db); b.delete(doc(db, "hubExams", id)); b.delete(doc(db, "hubTrialPapers", id)); await b.commit(); return true; },
  async listTrialPapers() { try { const s = await getDocs(collection(db, "hubTrialPapers")); return s.docs.map((d) => d.data()); } catch { return []; } },
  async getTrialPaper(id) { try { const s = await getDoc(doc(db, "hubTrialPapers", id)); return s.exists() ? s.data() : null; } catch { return null; } },
  async submitTrial(sub) { const ref = await addDoc(collection(db, "hubTrialSubs"), { ...clean(sub), submittedAt: serverTimestamp() }); return ref.id; },
  async listTrialSubs() { const s = await getDocs(collection(db, "hubTrialSubs")); return s.docs.map((d) => ({ id: d.id, ...d.data(), submittedAt: toMs(d.data().submittedAt) })); },
  async saveTrialGrade(id, grade) { await setDoc(doc(db, "hubTrialSubs", id), { grade: clean(grade) }, { merge: true }); return true; },
  async deleteTrialSub(id) { await deleteDoc(doc(db, "hubTrialSubs", id)); return true; },
  // Khiếu nại chấm điểm: học sinh gửi, quản trị xử lý; học sinh xem lại trạng thái qua mã khiếu nại.
  async addComplaint(c) { const ref = await addDoc(collection(db, "hubComplaints"), { ...clean(c), status: "open", at: serverTimestamp() }); return ref.id; },
  async getComplaint(id) { try { const s = await getDoc(doc(db, "hubComplaints", id)); return s.exists() ? { id, ...s.data(), at: toMs(s.data().at) } : null; } catch { return null; } },
  async listComplaints() { const s = await getDocs(collection(db, "hubComplaints")); return s.docs.map((d) => ({ id: d.id, ...d.data(), at: toMs(d.data().at) })).sort((a, b) => b.at - a.at); },
  async resolveComplaint(id, patch) { await setDoc(doc(db, "hubComplaints", id), { ...clean(patch), resolvedAt: Date.now() }, { merge: true }); return true; },
  // Thống kê điểm học thử (công khai, chỉ số lượng theo mức điểm 0–10) để so sánh với các bạn đã làm.
  async getTrialStats(id) { try { const s = await getDoc(doc(db, "hubTrialStats", id)); return s.exists() ? { n: s.data().n || 0, b: s.data().b || {} } : { n: 0, b: {} }; } catch { return { n: 0, b: {} }; } },
  async addTrialStat(id, bucket) { try { await setDoc(doc(db, "hubTrialStats", id), { n: increment(1), b: { [String(bucket)]: increment(1) } }, { merge: true }); } catch { /* không chặn */ } return true; },
  async saveResource(r) { const id = r.id || doc(collection(db, "hubResources")).id; await setDoc(doc(db, "hubResources", id), clean({ ...r, id })); return { ...r, id }; },
  async deleteResource(id) { await deleteDoc(doc(db, "hubResources", id)); return true; },
  async listEvents(days = 30) {
    const from = Timestamp.fromMillis(now() - days * 86400000);
    const s = await getDocs(query(collection(db, "hubEvents"), where("at", ">=", from)));
    return s.docs.map((d) => ({ id: d.id, ...d.data(), at: toMs(d.data().at) }));
  },
  async syncFromSalary() {
    const { getSalary } = await import("./firebaseAuth");
    const sal = getSalary();
    if (!sal) throw new Error("Chưa cấu hình VITE_SALARY_* trong .env.local");
    if (sal.auth.currentUser?.uid !== SALARY_OWNER_UID) { const e = new Error("Cần đăng nhập Salary Tracker"); e.code = "salary/login"; throw e; }
    const tag = (where) => (e) => { if (e?.code === "permission-denied") e.code = `${where}/denied`; throw e; };
    const [coursesSnap, settingsSnap, holidaysSnap] = await Promise.all([
      getDocs(collection(sal.db, "users", SALARY_OWNER_UID, "courses")),
      getDoc(doc(sal.db, "users", SALARY_OWNER_UID, "settings", "income")),
      getDocs(collection(sal.db, "users", SALARY_OWNER_UID, "holidays")).catch(() => ({ docs: [] })),
    ]).catch(tag("salary"));
    const holidays = holidaysSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const existing = await this.listAllClasses().catch(tag("hub"));
    const catalog = settingsSnap.exists() ? settingsSnap.data().subjectCatalog : null;
    const courses = coursesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const writes = [];
    const result = await mergeCourses(courses, catalog, existing, (id, data) => { writes.push([id, data]); }, holidays);
    for (let i = 0; i < writes.length; i += 400) {
      const b = writeBatch(db);
      writes.slice(i, i + 400).forEach(([id, data]) => b.set(doc(db, "hubClasses", id), clean(data), { merge: true }));
      await b.commit().catch(tag("hub"));
    }
    const { classes, ...counts } = result;
    return { ...counts, inherit: await syncRosters(classes, { list: this.listStudents, inherit: this.inheritStudents }) };
  },
  resetDemo: async () => true,
};

function clean(v) { return JSON.parse(JSON.stringify(v)); }
// Lớp đã kết thúc (hoặc đang ẩn vì hết khoá) mà có lớp lên khoá → đi theo nextId tới lớp mới nhất.
async function followNext(c, get) {
  if (!c || c.hidden) return null;
  let cur = c; const seen = new Set([c.id]);
  while (cur.nextId && !isVisible(cur) && !seen.has(cur.nextId)) {
    const n = await get(cur.nextId); if (!n || n.hidden) break;
    cur = n; seen.add(n.id);
  }
  // Lớp gốc phải đang mở; lớp tới qua lên khoá thì cho xem cả khi chưa khai giảng (đã xong hoặc nối vòng thì không).
  return isVisible(cur) || (seen.size > 1 && !isFinished(cur)) ? cur : null;
}
const baseOf = (cp) => String(cp).split("-")[0];
// Phòng làm bài mở đọc đề trong thời gian làm bài + 60 phút (tối thiểu 3 tiếng) kể từ lúc bấm Bắt đầu.
const roomMinutes = (m) => Math.max(180, (Number(m) || 0) + 60);
function poll(read, cb) {
  let last = "";
  const tick = () => { demo = loadDemo(); const v = read(); const j = JSON.stringify(v); if (j !== last) { last = j; cb(structuredClone(v)); } };
  tick(); const t = setInterval(tick, 1200);
  return () => clearInterval(t);
}
const unTs = (p) => ({ ...p, openAt: toMs(p.openAt) || null, closeAt: toMs(p.closeAt) || null });
const withTs = (p) => ({ ...p, openAt: p.openAt ? Timestamp.fromMillis(p.openAt) : null, closeAt: p.closeAt ? Timestamp.fromMillis(p.closeAt) : null });
// Đáp án đề học thử: chỉ che đơn giản, đủ để không lộ khi xem nhanh (đề học thử dùng để chấm điểm ngay).
export const hideKey = (s) => btoa(unescape(encodeURIComponent(s))).split("").reverse().join("");
export const showKey = (s) => { try { return decodeURIComponent(escape(atob(String(s).split("").reverse().join("")))); } catch { return ""; } };
// Bản đề học thử công khai (đã bỏ đáp án và bộ test).
function trialPaperOf(e) {
  return { key: hideKey(e.content || ""), levels: e.levels || null, examId: e.id, title: e.title || "", content: stripAnswers(e.content || ""), group: e.group || "", level: e.level || "", difficulty: e.difficulty || "medium", durationMin: Number(e.durationMin) || 0, attachmentUrl: e.attachmentUrl || "", updatedAt: e.updatedAt || now() };
}
function sortStudents(list) { return list.sort((a, b) => (a.order || 999) - (b.order || 999) || (a.createdAt || 0) - (b.createdAt || 0)); }

// Mọi hàm demo đợi dữ liệu demo tải xong; hàm watch* trả về hàm huỷ ngay lập tức.
function lazyDemo(api) {
  return Object.fromEntries(Object.entries(api).map(([name, fn]) => [name, name.startsWith("watch")
    ? (...args) => { let off = null; let stop = false; demoReady.then(() => { if (!stop) off = fn(...args); }); return () => { stop = true; off?.(); }; }
    : (...args) => demoReady.then(() => fn(...args))]));
}
const base = IS_DEMO ? lazyDemo(demoApi) : fireApi;

// Xem thử: cần đăng nhập quản trị trên trình duyệt này (Firebase Auth chỉ tải khi xem thử).
let adminCheck = null;
async function adminReady() {
  if (IS_DEMO) return true;
  adminCheck ||= import("./firebaseAuth").then(async ({ auth }) => { await auth.authStateReady(); return !!auth.currentUser; }).catch(() => false);
  return adminCheck;
}
const previewOn = async () => isPreview() && (await adminReady());

export const api = {
  ...base,
  async listPublicClasses() { return (await previewOn()) ? (await base.listAllClasses()).filter(isActive) : base.listPublicClasses(); },
  async getPublicClass(id) { return (await previewOn()) ? base.getClassRaw(id) : base.getPublicClass(id); },
  async findClassByCode(code) { return (await previewOn()) ? (await base.listAllClasses()).filter(isActive).find((c) => c.code === code) || null : base.findClassByCode(code); },
  async getPaper(classId, cp) { return (await previewOn()) ? base.getPaperRaw(classId, cp) : base.getPaper(classId, cp); },
  async getExam(id) { return (await adminReady()) ? base.getExam(id) : null; },
  async addTrialStat(id, bucket) { return isPreview() ? true : base.addTrialStat(id, bucket); },
};

// Ghi sự kiện 1 lần/phiên cho mỗi khoá để số liệu không bị thổi phồng.
export function track(type, classId = "", checkpoint = "") {
  if (isPreview()) return;
  const k = `lm-ev:${type}:${classId}:${checkpoint}`;
  try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch { /* ẩn danh */ }
  api.logEvent(type, classId, checkpoint);
}
