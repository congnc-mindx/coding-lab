import { presetKey } from "./presets";

// Nhóm robot (PRE, ARM...): không có slide, cuối khoá chia nhóm. Phân loại lấy từ Salary Tracker.
export const isRobotics = (c) => c?.category ? c.category === "robotics" : /^(PRE|ARM)/.test(presetKey(c));
