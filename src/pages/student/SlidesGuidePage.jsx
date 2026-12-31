import useTitle from "../../hooks/useTitle";
import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowUpRight, Check, House, Lightbulb, Star } from "lucide-react";
import SlideExample from "../../components/SlideExamples";
import { scrollToId } from "../../components/SmoothScroll";
import { useSite } from "../../hooks/useSite";
import { isUrl } from "../../lib/text";

const TAGS = {
  must: { label: "Dễ, bắt buộc", color: "var(--color-mint)" },
  easy: { label: "Dễ, nên có", color: "var(--color-sky)" },
  flex: { label: "Gợi ý, làm linh hoạt", color: "var(--color-accent)" },
};

// no: số thứ tự khi trình bày; ease: càng nhiều sao càng dễ.
const PARTS = [
  { no: 1, id: "cover", title: "Chào mừng", tag: "must", ease: 5, time: "5 phút", when: "Làm ngay trong lượt 1. Chưa chốt tên sản phẩm thì ghi tên tạm.",
    need: ["Tên sản phẩm, viết to nhất trang", "Tên của bạn và mã lớp", "Một hình đại diện cho sản phẩm"], tips: ["Dùng luôn nhân vật hoặc ảnh màn hình đầu", "Gõ \"game\", \"website\" trong mục Mẫu của Canva"], avoid: "Quên đổi tên công ty, tên người có sẵn trong mẫu" },
  { no: 2, id: "toc", title: "Bố cục", tag: "must", ease: 5, time: "5 phút", when: "Làm trong lượt 1, xem lại một lần khi đã xong hết slides.",
    need: ["Danh sách các phần sẽ trình bày", "Đánh số để người nghe dễ theo dõi", "Tên phần trùng với tiêu đề từng trang"], tips: ["Chép tiêu đề các trang khung vào là xong", "5 đến 7 dòng là vừa"], avoid: "Thêm hoặc bớt trang nhưng quên sửa lại bố cục" },
  { no: 3, id: "me", title: "Giới thiệu bản thân", tag: "must", ease: 5, time: "10 phút", when: "Làm trong lượt 1. Trang này không phụ thuộc vào sản phẩm.",
    need: ["Tên, tuổi hoặc lớp, mã lớp đang học", "Hai, ba sở thích", "Một điều thú vị khi làm sản phẩm"], tips: ["Dùng ảnh, hình vẽ hoặc nhân vật thay cho chữ", "Kể một chi tiết riêng để mọi người nhớ"], avoid: "Ghi địa chỉ nhà, số điện thoại, email hoặc ngày sinh đầy đủ" },
  { no: 6, id: "demo", title: "Chạy thử dự án", tag: "must", ease: 4, time: "15 phút", when: "Tạo trang ở lượt 1, chèn ảnh ở lượt 2 khi sản phẩm đã chạy được.",
    need: ["1 đến 3 ảnh chụp sản phẩm", "Cách chơi hoặc cách dùng, tối đa 4 dòng", "Link hoặc nút mở sản phẩm"], tips: ["Mở sẵn sản phẩm ở tab khác trước khi nói", "Quay sẵn một video ngắn để phòng khi lỗi mạng"], avoid: "Để trang chỉ có chữ \"Demo\", không có hình" },
  { no: 10, id: "thanks", title: "Cảm ơn", tag: "must", ease: 5, time: "3 phút", when: "Làm trong lượt 1, chép từ trang chào mừng sang rồi đổi chữ.",
    need: ["Một câu cảm ơn ngắn", "Một hình cho vui mắt"], tips: ["Kèm link sản phẩm để mọi người mở thử", "Dùng lại nền trang chào mừng cho đồng bộ"], avoid: "Viết lời cảm ơn thành một đoạn dài" },
  { no: 11, id: "qa", title: "Q&A", tag: "easy", ease: 5, time: "3 phút", when: "Làm trong lượt 1. Có thể gộp chung với trang cảm ơn nếu đã đủ 8 trang.",
    need: ["Một dòng mời đặt câu hỏi là đủ"], tips: ["Chuẩn bị trước câu trả lời cho \"Phần nào khó nhất?\"", "Chưa biết trả lời thì nói sẽ tìm hiểu thêm"], avoid: "Đoán bừa khi chưa chắc câu trả lời" },
  { no: 4, id: "process", title: "Quá trình làm sản phẩm", tag: "flex", ease: 3, time: "20 phút", when: "Lượt 1 chỉ cần tạo khung các mốc. Lượt 2 điền việc đã làm thật.",
    need: ["3 đến 5 mốc: tuần, buổi hoặc bước", "Mỗi mốc một việc chính", "Ảnh sản phẩm lúc đầu và lúc sau, nếu có"], tips: ["Dùng sơ đồ đường thời gian có sẵn trong Canva", "Nhìn lại ảnh chụp màn hình để nhớ thứ tự"], avoid: "Viết thành đoạn dài, hoặc chép quy trình trên mạng không đúng bài mình" },
  { no: 5, id: "features", title: "Các tính năng", tag: "flex", ease: 4, time: "10 phút", when: "Lượt 1 ghi tên các tính năng định làm. Lượt 2 xoá cái chưa kịp làm, thêm hình.",
    need: ["3 đến 5 tính năng chính", "Mỗi tính năng một dòng: dùng để làm gì", "Một hình nhỏ hoặc biểu tượng cho mỗi ý"], tips: ["Nhìn vào sản phẩm và hỏi: \"Người dùng làm được gì?\"", "Đánh dấu tính năng mình tự hào nhất để nói kỹ hơn"], avoid: "Liệt kê tính năng chưa làm xong như thể đã có" },
  { no: 7, id: "pros", title: "Ưu, nhược điểm", tag: "flex", ease: 3, time: "10 phút", when: "Để dành đến lượt 2, sau khi có ít nhất một người dùng thử.",
    need: ["2 hoặc 3 điểm sản phẩm làm tốt", "1 hoặc 2 điểm còn yếu", "Mỗi ý là một điều thấy được khi dùng thử"], tips: ["Chia trang làm hai cột cho dễ nhìn", "Lấy nhược điểm làm ý mở đầu cho trang định hướng"], avoid: "Ghi \"không có nhược điểm\", hoặc chỉ khen chung chung" },
  { no: 8, id: "hard", title: "Khó khăn", tag: "flex", ease: 2, time: "20 phút", when: "Để dành đến lượt 2. Đây là trang ít bạn làm, nên rất dễ gây ấn tượng.",
    need: ["Một lỗi hoặc một việc khó nhớ nhất", "Đã thử những cách nào", "Cuối cùng sửa ra sao, học được gì"], tips: ["Theo 3 ô: Gặp gì, Đã thử, Cách sửa", "Chụp đúng đoạn code hoặc khối lệnh đã sửa"], avoid: "Chỉ ghi \"code khó\", không nói khó ở đâu" },
  { no: 9, id: "next", title: "Định hướng", tag: "flex", ease: 3, time: "10 phút", when: "Để dành đến lượt 2, khi đã chơi thử và biết sản phẩm còn thiếu gì.",
    need: ["Điều sản phẩm còn thiếu", "2 hoặc 3 ý muốn làm tiếp", "Mỗi ý là một việc cụ thể"], tips: ["Hỏi người chơi thử: \"Muốn có thêm gì?\"", "Bắt đầu bằng câu: \"Nếu có thêm 1 tháng...\""], avoid: "Viết chung chung như \"làm cho hay hơn\"" },
];
const BY_NO = [...PARTS].sort((a, b) => a.no - b.no);

const ROUNDS = [
  { title: "Lượt 1: Dựng khung", sub: "Làm sớm, khoảng 40 phút", color: "var(--color-mint)", steps: ["Tạo đủ 8 trang trống, đặt tiêu đề cho từng trang", "Chọn một phong cách: 2 phông chữ, 3 màu", "Làm xong các trang dễ: chào mừng, bố cục, giới thiệu bản thân, cảm ơn, Q&A"] },
  { title: "Lượt 2: Điền nội dung", sub: "Khi sản phẩm đã gần xong", color: "var(--color-accent)", steps: ["Chụp ảnh sản phẩm, dán vào trang chạy thử", "Quay lại viết quá trình, tính năng, ưu nhược điểm, khó khăn, định hướng", "Tập nói một lần, bấm giờ, bỏ bớt chữ thừa"] },
];
const STYLES = [
  ["cover", "Kiểu game", "Nền tối, màu nổi, hình pixel. Hợp với Scratch, Game Maker."],
  ["clean", "Kiểu gọn gàng", "Nền trắng, một màu nhấn. Hợp với website, ứng dụng, dữ liệu."],
  ["cute", "Kiểu vui tươi", "Màu nhẹ, góc bo tròn, nhiều hình. Hợp với câu chuyện, game nhẹ nhàng."],
];
const MISTAKES = [
  ["Sót chữ có sẵn của mẫu", "Tìm và xoá \"Lorem ipsum\", \"reallygreatsite.com\", tên công ty lạ."],
  ["Còn trang trống", "Trang nào chưa có nội dung thì điền, hoặc xoá đi."],
  ["Bố cục không khớp", "Đếm lại số phần và thứ tự sau khi sửa slides."],
  ["Chép nguyên đoạn dài", "Viết lại bằng lời của mình, mỗi ý một dòng."],
  ["Lộ thông tin riêng", "Bỏ địa chỉ, số điện thoại, email, ngày sinh đầy đủ."],
  ["Nội dung quá chung", "Thay \"game chưa hay\" bằng một điểm cụ thể, ví dụ \"chỉ có 1 màn chơi\"."],
];
const CHECKS = ["Có ít nhất 8 trang", "Đủ 5 trang bắt buộc", "Có ảnh thật của sản phẩm", "Không còn chữ có sẵn của mẫu", "Đọc được từ cuối lớp", "Link sản phẩm mở được trên máy khác", "Đã tập nói, trong khoảng 3 đến 5 phút"];
const SUBMIT = ["Trong Canva, bấm Chia sẻ", "Chọn Bất kỳ ai có liên kết", "Bấm Sao chép liên kết", "Vào trang lớp trên CodingLab, phần Buổi 14, bấm Gửi dự án", "Điền tên dự án, dán link slides và link sản phẩm"];

const CHECK_KEY = "lm-slides-check";
const readChecks = () => { try { const v = JSON.parse(localStorage.getItem(CHECK_KEY)); return Array.isArray(v) ? v : []; } catch { return []; } };

const Ease = ({ n }) => <span className="inline-flex gap-0.5" role="img" aria-label={`Độ dễ ${n} trên 5`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={15} className={i <= n ? "fill-sun text-sun" : "fill-cream text-cream"} />)}</span>;
const Num = ({ children, color }) => <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full font-mono text-sm font-bold text-[#fff]" style={{ background: color }}>{children}</span>;
const Tag = ({ tag }) => <span className="text-xs font-semibold" style={{ color: TAGS[tag].color }}>{TAGS[tag].label}</span>;
const Frame = ({ name }) => <div className="overflow-hidden rounded-lg border border-line"><SlideExample name={name} /></div>;

function Head({ id, kicker, title, children }) {
  return (
    <div id={id} className="mt-14">
      <p className="kicker">{kicker}</p>
      <h2 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">{title}</h2>
      {children && <p className="mt-2 max-w-2xl text-ink-soft">{children}</p>}
    </div>
  );
}

function Notes({ title, color, items }) {
  return (
    <div>
      <h4 className="text-sm font-bold" style={{ color }}>{title}</h4>
      <ul className="mt-1.5 space-y-1">
        {items.map((t) => <li key={t} className="flex gap-2.5 text-[15px] leading-6"><span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: color }} />{t}</li>)}
      </ul>
    </div>
  );
}

function Part({ p }) {
  return (
    <article id={`phan-${p.no}`} className="chunk grid gap-5 p-4 sm:p-5 lg:grid-cols-2 lg:gap-7">
      <div className="min-w-0">
        <Frame name={p.id} />
        <p className="mt-2 text-xs text-ink-soft">Ví dụ minh hoạ, không cần làm giống.</p>
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-3"><Num color={TAGS[p.tag].color}>{p.no}</Num><h3 className="font-display text-xl font-bold">{p.title}</h3></div>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft"><Tag tag={p.tag} /><Ease n={p.ease} /><span>khoảng {p.time}</span></p>
        <div className="mt-4 space-y-3.5">
          <Notes title="Cần có" color="var(--color-mint)" items={p.need} />
          <Notes title="Mẹo làm nhanh" color="var(--color-sky)" items={p.tips} />
          <Notes title="Nên tránh" color="var(--color-coral)" items={[p.avoid]} />
        </div>
        <p className="mt-4 border-t border-line pt-3 text-sm text-ink-soft"><b className="text-ink">Làm lúc nào?</b> {p.when}</p>
      </div>
    </article>
  );
}

// Danh sách tự kiểm tra, nhớ trên máy của học sinh.
function Checklist() {
  const [done, setDone] = useState(readChecks);
  const toggle = (t) => setDone((d) => {
    const next = d.includes(t) ? d.filter((x) => x !== t) : [...d, t];
    try { localStorage.setItem(CHECK_KEY, JSON.stringify(next)); } catch { /* chế độ riêng tư: chỉ giữ tới khi đóng trang */ }
    return next;
  });
  const n = CHECKS.filter((t) => done.includes(t)).length;
  return (
    <div className="chunk p-5">
      <div className="flex items-baseline justify-between gap-3"><h3 className="font-display text-xl font-bold">Trước buổi 14</h3><span className="font-mono text-sm text-ink-soft" aria-live="polite">{n}/{CHECKS.length}</span></div>
      <ul className="mt-3">
        {CHECKS.map((t) => {
          const on = done.includes(t);
          return (
            <li key={t}><label className="flex items-center gap-3 rounded-md py-2 text-[15px]">
              <input type="checkbox" checked={on} onChange={() => toggle(t)} className="peer sr-only" />
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 border-mint peer-focus-visible:ring-4 peer-focus-visible:ring-mint/30 ${on ? "bg-mint text-[#fff]" : "bg-mint/10"}`}>{on && <Check size={15} strokeWidth={3} />}</span>
              <span className={on ? "text-ink-soft line-through" : ""}>{t}</span>
            </label></li>
          );
        })}
      </ul>
    </div>
  );
}

// Slides thật của học sinh, lấy trực tiếp từ thư mục Drive: thêm file vào thư mục là ở đây có ngay.
function Samples({ url }) {
  const id = url.match(/\/folders\/([\w-]+)/)?.[1];
  return (
    <>
      <Head id="mau" kicker="Bài thật" title="Slides mẫu của học sinh">Bài của các bạn khoá trước. Bấm vào một bài để xem. Mã lớp nằm ở cuối tên file, ví dụ SB, SA, SI là Scratch, GA là Game Maker.</Head>
      {id && (
        <div className="mt-4 overflow-hidden rounded-xl border border-line bg-[#fff]">
          <iframe title="Slides mẫu của học sinh trên Google Drive" src={`https://drive.google.com/embeddedfolderview?id=${id}#grid`} loading="lazy" className="block h-[420px] w-full sm:h-[480px]" />
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <a href={url} target="_blank" rel="noreferrer" className="btn btn-ghost">Mở thư mục trên Drive <ArrowUpRight size={16} /></a>
        <p className="min-w-0 flex-1 basis-64 text-sm text-ink-soft">Xem để lấy ý tưởng về bố cục và cách kể, không chép lại nội dung.</p>
      </div>
    </>
  );
}

// Hướng dẫn làm slides thuyết trình cuối khoá, dùng chung cho mọi môn có thuyết trình.
export default function SlidesGuidePage() {
  const { state, key } = useLocation();
  useTitle("Hướng dẫn làm slides – CodingLab");
  const { site } = useSite();
  const samples = isUrl(site.slides?.samplesUrl) ? site.slides.samplesUrl : "";
  // Vào từ nút Slides mẫu: cuộn thẳng tới phần đó.
  const [params] = useSearchParams();
  const toSamples = params.get("muc") === "mau" && !!samples;
  useEffect(() => { if (!toSamples) return; const t = setTimeout(() => scrollToId("mau"), 350); return () => clearTimeout(t); }, [toSamples, key]);
  const easy = PARTS.filter((p) => p.tag !== "flex"); const flex = PARTS.filter((p) => p.tag === "flex");
  return (
    <div className="mx-auto max-w-6xl px-5 pt-6">
      <Link to={state?.classId ? `/lop/${state.classId}` : "/tai-lieu"} className="no-print inline-flex items-center gap-1.5 font-mono text-sm text-ink-soft hover:text-ink"><ArrowLeft size={15} /> {state?.classId ? `lớp ${state.code}` : "tài nguyên"}</Link>

      <section className="mt-6 grid items-center gap-8 lg:grid-cols-2">
        <div>
          <p className="kicker">Cẩm nang buổi 14</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold leading-tight sm:text-5xl sm:leading-[1.1]">Làm slides thuyết trình cuối khoá</h1>
          <p className="mt-4 max-w-xl text-lg text-ink-soft">Phần nào dễ thì làm trước, phần nào khó thì để dành. Có gợi ý và ví dụ cho từng trang.</p>
          <p className="mt-5 flex items-center gap-3 rounded-lg bg-accent-soft px-4 py-3"><House size={20} className="shrink-0 text-accent" /><span>Làm slides là <b>nhiệm vụ ở nhà</b>, không làm tại lớp.</span></p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" onClick={() => scrollToId("ban-do")} className="btn btn-primary">Xem {PARTS.length} phần <ArrowDown size={16} /></button>
            {samples && <button type="button" onClick={() => scrollToId("mau")} className="btn btn-ghost">Xem slides mẫu <ArrowDown size={16} /></button>}
          </div>
        </div>
        <Frame name="cover" />
      </section>

      <Head kicker="Đọc trước" title="Ba điều cần nhớ" />
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {[["Làm ở nhà", "Giờ học trên lớp dành cho sản phẩm và để hỏi lỗi code. Slides làm ở nhà, mỗi lần một ít."], ["Ít nhất 8 trang", "5 trang bắt buộc và đều dễ. Các trang còn lại tự chọn theo gợi ý bên dưới."], ["Không cần giống ai", "Màu sắc, hình ảnh, thứ tự các trang gợi ý là của bạn. Miễn người nghe hiểu và thấy thích."]].map(([t, d]) => (
          <div key={t} className="chunk p-5"><h3 className="font-display text-xl font-bold">{t}</h3><p className="mt-1.5 text-ink-soft">{d}</p></div>
        ))}
      </div>
      <p className="mt-3 text-[15px]">Thời lượng nói: <b>3 đến 5 phút</b>, gồm cả phần chạy thử.</p>

      {samples && <Samples url={samples} />}

      <Head id="ban-do" kicker={`${PARTS.length} phần`} title="Phần nào dễ, phần nào khó?">Năm phần màu xanh lá là bắt buộc, chọn thêm ít nhất 3 trang nữa cho đủ 8. Càng nhiều sao càng dễ. Bấm vào một phần để xem ví dụ.</Head>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {BY_NO.map((p) => (
          <button key={p.no} type="button" onClick={() => scrollToId(`phan-${p.no}`)} className="chunk flex items-center gap-3 p-4 text-left transition hover:border-ink">
            <Num color={TAGS[p.tag].color}>{p.no}</Num>
            <span className="min-w-0 flex-1"><span className="block font-semibold">{p.title}</span><span className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1"><Ease n={p.ease} /><Tag tag={p.tag} /></span></span>
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-ink-soft">Có thể thêm trang khác như ý tưởng, cách chơi, công nghệ sử dụng, phân công trong nhóm.</p>

      <Head kicker="Cách làm" title="Dựng khung trước, điền nội dung sau">Không cần làm một mạch từ đầu đến cuối. Chia làm hai lượt sẽ nhẹ hơn nhiều.</Head>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {ROUNDS.map((r) => (
          <div key={r.title} className="chunk p-5">
            <h3 className="font-display text-xl font-bold" style={{ color: r.color }}>{r.title}</h3>
            <p className="text-sm text-ink-soft">{r.sub}</p>
            <ol className="mt-4 space-y-3">{r.steps.map((s, i) => <li key={s} className="flex gap-3"><Num color={r.color}>{i + 1}</Num><span className="pt-0.5">{s}</span></li>)}</ol>
          </div>
        ))}
      </div>
      <p className="mt-3 flex gap-3 rounded-lg bg-sun/20 px-4 py-3 text-[15px]"><Lightbulb size={19} className="mt-0.5 shrink-0" /><span><b>Để lượt 2 dễ hơn:</b> mỗi khi gặp lỗi hoặc làm xong một phần, chụp màn hình lại và ghi một dòng. Đến lúc làm trang quá trình và khó khăn, chỉ cần mở ảnh ra chọn.</span></p>

      <Head kicker="Làm trước" title="Các trang dễ">Làm được ngay từ lượt 1, kể cả khi sản phẩm chưa xong.</Head>
      <div className="mt-4 space-y-4">{easy.map((p) => <Part key={p.no} p={p} />)}</div>

      <Head kicker="Để dành" title="Các trang cần nội dung">Tạo khung trước, xong sản phẩm rồi quay lại viết. Mỗi bạn làm theo cách của mình.</Head>
      <div className="mt-4 space-y-4">{flex.map((p) => <Part key={p.no} p={p} />)}</div>

      <Head kicker="Trang trí" title="Một nội dung, nhiều phong cách">Cùng một trang chào mừng, có thể làm theo cách mình thích. Chọn một kiểu rồi dùng cho cả bài.</Head>
      <div className="mt-4 grid gap-5 md:grid-cols-3">
        {STYLES.map(([name, t, d]) => <div key={name}><Frame name={name} /><h3 className="mt-3 font-display text-lg font-bold">{t}</h3><p className="text-[15px] text-ink-soft">{d}</p></div>)}
      </div>
      <p className="mt-4 text-[15px]"><b>2 phông chữ</b> (một cho tiêu đề, một cho nội dung), <b>3 màu chính</b> (nền, chữ, màu nhấn), <b>chữ nội dung từ cỡ 24</b> trở lên.</p>

      <Head kicker="So sánh" title="Bớt chữ, thêm hình">Slides để người nghe nhìn, còn phần giải thích thì nói bằng lời.</Head>
      <div className="mt-4 grid gap-5 md:grid-cols-2">
        {[["wordy", "Khó theo dõi", "var(--color-coral)", "Một đoạn dài, người nghe bận đọc. Chữ nhạt trên nền nhạt."], ["short", "Dễ hiểu ngay", "var(--color-mint)", "Ba ý ngắn, có ảnh sản phẩm. Chữ sáng trên nền tối, nhìn rõ từ cuối lớp."]].map(([name, t, c, d]) => (
          <div key={name}><Frame name={name} /><h3 className="mt-3 font-display text-lg font-bold" style={{ color: c }}>{t}</h3><p className="text-[15px] text-ink-soft">{d}</p></div>
        ))}
      </div>
      <p className="mt-4 text-[15px]">Thử đứng cách màn hình 3 mét. Nếu không đọc được thì chữ còn nhỏ hoặc màu chưa đủ rõ.</p>

      <Head kicker="Soát lại" title="Sáu lỗi hay gặp">Rút ra từ gần 100 bài thuyết trình của các khoá trước. Sửa mỗi lỗi chỉ mất vài phút.</Head>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {MISTAKES.map(([t, d], i) => <div key={t} className="chunk flex gap-3 p-4"><Num color="var(--color-coral)">{i + 1}</Num><div className="min-w-0"><h3 className="font-semibold">{t}</h3><p className="mt-0.5 text-[15px] text-ink-soft">{d}</p></div></div>)}
      </div>

      <Head kicker="Về đích" title="Kiểm tra lần cuối và nộp link" />
      <div className="mt-4 grid items-start gap-3 md:grid-cols-2">
        <Checklist />
        <div className="chunk p-5">
          <h3 className="font-display text-xl font-bold">Nộp slides và sản phẩm</h3>
          <ol className="mt-4 space-y-3">{SUBMIT.map((s, i) => <li key={s} className="flex gap-3"><Num color="var(--color-accent)">{i + 1}</Num><span className="pt-0.5">{s}</span></li>)}</ol>
          <p className="mt-4 border-t border-line pt-3 text-sm text-ink-soft"><b className="text-ink">Chưa thấy nút Gửi dự án?</b> Nút chỉ hiện khi thầy cô mở nhận dự án. Cứ giữ link lại và gửi sau.</p>
        </div>
      </div>
    </div>
  );
}
