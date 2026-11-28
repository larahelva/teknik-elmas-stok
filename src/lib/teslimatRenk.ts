import type { TeslimatDurumuAdi } from "./etiketler";

export const DURUM_RENK: Record<TeslimatDurumuAdi, { zemin: string; kenar: string; yazi: string }> = {
  PLANLANDI: { zemin: "#d6e8f7", kenar: "#005aaa", yazi: "#023a63" },
  HAZIRLANIYOR: { zemin: "#fef3c7", kenar: "#d97706", yazi: "#78350f" },
  TESLIM_EDILDI: { zemin: "#d1fae5", kenar: "#059669", yazi: "#064e3b" },
  IPTAL: { zemin: "#f1f5f9", kenar: "#94a3b8", yazi: "#64748b" },
};

export const EKSIK_RENK = { zemin: "#fee2e2", kenar: "#dc2626", yazi: "#7f1d1d" };
