// Bộ đề có sẵn trong mã nguồn (thư mục exams/). Trang quản trị tự thêm vào Firebase nếu còn thiếu.
import trialPython from "../../exams/python-trial.json";
import csb from "../../exams/csb-checkpoints.json";

export const BUNDLED_EXAMS = [...trialPython, ...csb];
