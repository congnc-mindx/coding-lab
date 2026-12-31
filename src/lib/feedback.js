// Mở hộp gửi góp ý từ bất kỳ đâu trên trang học sinh (chân trang, hộp Trợ giúp).
export const FEEDBACK_EVENT = "lm-feedback";
export const openFeedback = () => window.dispatchEvent(new Event(FEEDBACK_EVENT));
