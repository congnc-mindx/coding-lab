// Giờ dạng HH:MM và buổi kiểm tra theo số buổi.
import { CLASS_CHECKPOINTS } from "./constants";

export const hhmm = (n) => `${String(Math.floor(n / 60) % 24).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
export const checkpointAt = (n) => CLASS_CHECKPOINTS.find((c) => c.session === n);
