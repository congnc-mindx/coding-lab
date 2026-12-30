import { Select } from "../../components/ui";
import { isActive, isFinished } from "../../lib/visibility";

/** Lớp theo thứ tự: đang học, đã xong, sắp khai giảng. */
export const sortClasses = (classes) => {
  const rank = (c) => (isActive(c) ? 0 : isFinished(c) ? 1 : 2);
  return [...classes].sort((a, b) => rank(a) - rank(b) || a.code.localeCompare(b.code));
};

export default function ClassSelect({ classes, value, onChange }) {
  return <Select mono value={value} onChange={onChange} options={sortClasses(classes).map((c) => ({ value: c.id, label: c.code, hint: c.campus || "", group: isActive(c) ? "Đang học" : isFinished(c) ? "Đã xong" : "Sắp khai giảng" }))} />;
}
