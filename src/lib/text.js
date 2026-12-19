export const normalize = (v) => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().trim();
export const isUrl = (v) => /^https?:\/\/\S+$/i.test(String(v || "").trim());
