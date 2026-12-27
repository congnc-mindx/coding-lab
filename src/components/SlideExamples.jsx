// Hình minh hoạ cho trang hướng dẫn làm slides: mỗi hình là một trang slide 960 x 540 vẽ bằng SVG.
const INK = "#1D2433", SUN = "#F7C948", NIGHT = "#232B52", CARD = "#33407A", ORANGE = "#E8590C", MINT = "#2F9E6E", SKY = "#3A7BD5", CORAL = "#D64545", PINK = "#D9578F";

const CAT = [".K.........K.", "KOK.......KOK", "KPOKKKKKKKOPK", "KOOOOOOOOOOOK", "KOOOOOOOOOOOK", "KOOWkOOOWkOOK", "KOOkkOOOkkOOK", "KPPOOOPOOOPPK", "KOOOkOOOkOOOK", ".KOOOkkkOOOK.", "..KKKKKKKKK.."];
const CAT_COLORS = { K: INK, k: INK, O: "#F59E4B", W: "#fff", P: "#F6A5B8" };
// Gộp các ô cùng màu liền nhau trên một hàng để hình nhẹ và không hở khe.
const CAT_RUNS = CAT.flatMap((row, y) => [...row.matchAll(/([A-Za-z])\1*/g)].map((m) => ({ x: m.index, y, w: m[0].length, c: CAT_COLORS[m[1]] })));
const Cat = ({ x, y, u }) => <g transform={`translate(${x} ${y}) scale(${u})`} shapeRendering="crispEdges">{CAT_RUNS.map((r) => <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />)}</g>;

const STAR = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.2 : 0.5; const t = (Math.PI * i) / 5 - Math.PI / 2; return `${(0.5 + r * Math.cos(t)).toFixed(3)},${(0.5 + r * Math.sin(t)).toFixed(3)}`; }).join(" ");
const Star = ({ x, y, d }) => <polygon points={STAR} fill={SUN} transform={`translate(${x} ${y}) scale(${d})`} />;

// Chữ nhiều dòng; y là đường chân của dòng đầu.
function T({ x, y, size = 26, fill = "#fff", bold, mid, lh = 1.3, children }) {
  const lines = Array.isArray(children) ? children : [children];
  return <text x={x} y={y} fontSize={size} fill={fill} fontWeight={bold ? 700 : 400} textAnchor={mid ? "middle" : "start"}>{lines.map((l, i) => <tspan key={i} x={x} dy={i ? size * lh : 0}>{l}</tspan>)}</text>;
}
const Pill = ({ x, y, w, c, children }) => <><rect x={x} y={y} width={w} height={42} rx={21} fill={c} /><T x={x + w / 2} y={y + 29} size={22} bold mid>{children}</T></>;
const Night = () => <><rect width={960} height={540} fill={NIGHT} />{[[200, 30, 4], [320, 50, 4], [470, 95, 3], [640, 45, 4], [760, 130, 3], [885, 70, 5], [910, 230, 3], [40, 260, 3]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#8E9BD6" />)}</>;
const Ground = () => <><rect y={480} width={960} height={60} fill="#4C9F70" /><rect y={480} width={960} height={12} fill="#7CC79A" /></>;
const Game = ({ x, y, w }) => (
  <g transform={`translate(${x} ${y}) scale(${w / 480})`}>
    <rect width={480} height={270} fill="#9AD3F0" /><rect y={236} width={480} height={34} fill="#4C9F70" />
    <rect x={60} y={170} width={120} height={18} fill="#7A5230" /><rect x={250} y={120} width={140} height={18} fill="#7A5230" />
    <Cat x={86} y={108} u={5.6} /><Star x={280} y={74} d={36} /><Star x={330} y={74} d={36} /><Star x={410} y={30} d={36} />
    <rect x={330} y={212} width={34} height={24} rx={6} fill={CORAL} /><T x={14} y={30} size={20} fill={INK} bold>Điểm: 120</T>
  </g>
);
const Columns = ({ h, items }) => items.map(([label, c, lines], i) => { const x = 50 + i * 295; return <g key={label}><rect x={x} y={140} width={270} height={h} rx={20} fill={CARD} /><Pill x={x + 20} y={160} w={160} c={c}>{label}</Pill><T x={x + 22} y={248} size={24} lh={1.45}>{lines}</T></g>; });

const EXAMPLES = {
  cover: ["Trang chào mừng: tên sản phẩm Mèo Bắt Sao viết to, tên và lớp, nhân vật mèo", () => <><Night /><Ground /><Cat x={700} y={340} u={12.7} /><Star x={610} y={120} d={54} /><Star x={760} y={190} d={70} /><Star x={850} y={90} d={44} /><T x={60} y={190} size={68} fill={SUN} bold>MÈO BẮT SAO</T><T x={60} y={258} size={28}>Sản phẩm cuối khoá Game Maker</T><T x={60} y={366} size={28} bold>{["Minh An", "Lớp GB00"]}</T></>],
  toc: ["Trang bố cục: năm phần đánh số từ 1 đến 5", () => <><Night /><T x={60} y={92} size={48} fill={SUN} bold>Hôm nay có gì?</T>{["Giới thiệu bản thân", "Quá trình làm game", "Chạy thử", "Khó khăn và định hướng", "Hỏi đáp"].map((t, i) => <g key={t} transform={`translate(60 ${130 + i * 74})`}><rect width={620} height={60} rx={16} fill={CARD} /><circle cx={33} cy={30} r={21} fill={SUN} /><T x={33} y={39} size={24} fill={INK} bold mid>{i + 1}</T><T x={76} y={39} bold>{t}</T></g>)}<Cat x={740} y={330} u={11} /><Star x={800} y={220} d={60} /></>],
  me: ["Trang giới thiệu bản thân: hình đại diện, lớp, sở thích và một điều vui", () => <><Night /><rect x={60} y={90} width={300} height={360} rx={30} fill={CARD} /><Cat x={112} y={190} u={15} /><T x={400} y={126} size={36} fill={SUN} bold>Xin chào, mình là Minh An</T>{[["Lớp", "GB00, Game Maker"], ["Thích", "bóng rổ, mèo, truyện"], ["Vui nhất", "lần đầu mèo biết nhảy"]].map(([a, b], i) => <g key={a} transform={`translate(400 ${180 + i * 92})`}><rect width={510} height={76} rx={18} fill={CARD} /><T x={24} y={47} size={24} fill={SUN} bold>{a}</T><T x={152} y={47} size={24}>{b}</T></g>)}</>],
  demo: ["Trang chạy thử: ảnh màn chơi, cách chơi và nút mở game", () => <><Night /><T x={60} y={92} size={48} fill={SUN} bold>Chơi thử nhé!</T><Game x={60} y={130} w={560} /><T x={660} y={160} size={28} fill={SUN} bold>Cách chơi</T><T x={660} y={210} size={24} lh={1.6}>{["A, D để chạy", "W để nhảy", "Bắt 10 ngôi sao", "là thắng"]}</T><rect x={660} y={385} width={220} height={60} rx={30} fill={ORANGE} /><T x={770} y={424} size={24} bold mid>Mở game</T></>],
  thanks: ["Trang cảm ơn: một câu cảm ơn và nhân vật mèo", () => <><Night /><Ground /><T x={480} y={205} size={58} fill={SUN} bold mid>Cảm ơn đã lắng nghe!</T><T x={480} y={266} size={27} mid>Mời thầy cô và các bạn chơi thử</T><Cat x={405} y={338} u={11.8} /></>],
  qa: ["Trang Q&A: bong bóng thoại ghi Hỏi mình đi", () => <><Night /><rect x={120} y={110} width={500} height={190} rx={40} fill="#fff" /><path d="M520 296h64l-32 46z" fill="#fff" /><T x={370} y={224} size={54} fill={INK} bold mid>Hỏi mình đi!</T><Cat x={610} y={340} u={13} /><Star x={740} y={120} d={80} /><Star x={840} y={220} d={46} /></>],
  process: ["Trang quá trình: đường thời gian bốn tuần", () => <><Night /><T x={60} y={92} size={46} fill={SUN} bold>Mình làm game thế nào?</T><rect x={110} y={232} width={740} height={8} fill="#5C6BB5" />{[["Tuần 1", ["Chọn ý tưởng,", "tìm hình"]], ["Tuần 2", ["Làm nhân vật", "chạy nhảy"]], ["Tuần 3", ["Thêm sao, điểm,", "âm thanh"]], ["Tuần 4", ["Sửa lỗi, nhờ", "bạn chơi thử"]]].map(([a, b], i) => <g key={a} transform={`translate(${50 + i * 220} 0)`}><circle cx={102} cy={236} r={32} fill={SUN} /><T x={102} y={247} size={30} fill={INK} bold mid>{i + 1}</T><rect y={300} width={205} height={150} rx={18} fill={CARD} /><T x={102} y={345} size={24} fill={SUN} bold mid>{a}</T><T x={102} y={385} size={21} mid>{b}</T></g>)}</>],
  hard: ["Trang khó khăn: ba ô Gặp gì, Đã thử, Cách sửa và một dòng code", () => <><Night /><T x={60} y={92} size={44} fill={SUN} bold>Mèo cứ rơi xuyên qua đất!</T><Columns h={210} items={[["Gặp gì", CORAL, ["Nhảy xuống là", "rơi mất"]], ["Đã thử", SKY, ["Giảm tốc độ rơi,", "vẫn lỗi"]], ["Cách sửa", MINT, ["Kiểm tra va chạm", "trước khi đi"]]]} /><rect x={50} y={380} width={860} height={100} rx={16} fill="#141A36" /><text x={76} y={438} fontSize={23} fill="#9BE3B8" style={{ fontFamily: "var(--font-mono)" }}>{"if (place_meeting(x, y + vsp, obj_dat)) { vsp = 0; }"}</text></>],
  next: ["Trang định hướng: ba ô Đã có, Còn thiếu, Sẽ làm", () => <><Night /><T x={60} y={92} size={46} fill={SUN} bold>Nếu có thêm 1 tháng...</T><Columns h={300} items={[["Đã có", MINT, ["1 màn chơi", "Tính điểm", "Nhạc nền"]], ["Còn thiếu", CORAL, ["Chưa có trùm", "Hơi dễ"]], ["Sẽ làm", SKY, ["Thêm 2 màn", "Chế độ 2 người"]]]} /></>],
  clean: ["Kiểu gọn gàng: nền trắng, một màu nhấn cam", () => <><rect width={960} height={540} fill="#fff" /><rect width={26} height={540} fill={ORANGE} /><T x={90} y={225} size={80} fill={INK} bold lh={1.1}>{["Mèo", "Bắt Sao"]}</T><rect x={90} y={345} width={90} height={8} fill={ORANGE} /><T x={90} y={400} size={28} fill="#5B6270">Minh An, lớp GB00</T><circle cx={760} cy={270} r={140} fill="#FDE7D7" /><Cat x={675} y={198} u={13} /></>],
  cute: ["Kiểu vui tươi: nền hồng nhạt, góc bo tròn, nhiều hình", () => <><rect width={960} height={540} fill="#FFD9E6" /><circle cx={115} cy={425} r={95} fill="#FFC2D6" /><circle cx={845} cy={115} r={95} fill="#FFE9A8" /><rect x={170} y={110} width={620} height={320} rx={60} fill="#fff" stroke={PINK} strokeWidth={8} /><T x={480} y={230} size={66} fill={PINK} bold mid>Mèo Bắt Sao</T><T x={480} y={298} size={27} fill={INK} mid>Minh An, lớp GB00</T><Cat x={412} y={335} u={10.5} /><Star x={120} y={70} d={90} /><Star x={790} y={380} d={100} /></>],
  wordy: ["Trang khó theo dõi: một đoạn chữ dài, chữ nhạt trên nền nhạt", () => <><rect width={960} height={540} fill="#7FB3E6" /><T x={40} y={66} size={42} fill="#FFE066" bold>Cách chơi</T><T x={40} y={124} size={25} fill="#E9F4FF" lh={1.5}>{["Khi vào trò chơi thì người chơi sẽ thấy màn hình bắt đầu, sau đó", "cần bấm vào nút bắt đầu để vào màn chơi chính, rồi dùng phím A", "để đi sang trái và phím D để đi sang phải và phím W để nhảy lên,", "người chơi phải nhảy qua các bậc để bắt các ngôi sao, mỗi ngôi", "sao được 10 điểm, nếu chạm vào chướng ngại vật màu đỏ thì sẽ", "thua và phải chơi lại từ đầu, còn nếu bắt được đủ 10 ngôi sao", "thì sẽ thắng."]}</T></>],
  short: ["Trang dễ hiểu: ảnh màn chơi và ba ý ngắn", () => <><Night /><T x={40} y={74} size={46} fill={SUN} bold>Cách chơi</T><Game x={40} y={120} w={500} />{[["A D", "Chạy"], ["W", "Nhảy"], ["10", "sao là thắng"]].map(([k, t], i) => <g key={k} transform={`translate(580 ${122 + i * 98})`}><rect width={110} height={76} rx={16} fill="#fff" /><T x={55} y={49} size={30} fill={INK} bold mid>{k}</T><T x={132} y={48} size={27} bold>{t}</T></g>)}</>],
};

export default function SlideExample({ name, className = "" }) {
  const [label, Draw] = EXAMPLES[name];
  return <svg viewBox="0 0 960 540" role="img" aria-label={label} className={`block h-auto w-full ${className}`}><Draw /></svg>;
}
