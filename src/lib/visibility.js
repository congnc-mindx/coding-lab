// Lớp hiện với học sinh khi: đã khai giảng VÀ thầy không bấm ẩn.
export const todayISO = () => new Date().toLocaleDateString("sv-SE");
export const isStarted = (c) => !!c?.startDate && c.startDate <= todayISO();
export const isVisible = (c) => !!c && !c.hidden && isStarted(c);
