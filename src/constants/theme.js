// Waktu kuliah → rona (serona dengan poster, lihat biro/jana/ronaPoster.js)
const WAKTU_RONA = { Subuh: "nila", Duha: "kuning", Zohor: "teal", Asar: "jingga", Jumaat: "langit", Maghrib: "merah", Isyak: "ungu" }

const lightTheme = {
  // Titik kecil bagi setiap rona (petunjuk kuliah pada jalur hari)
  titik: { nila: "#4338ca", kuning: "#d97706", teal: "#0d9488", jingga: "#ea580c", hijau: "#16a34a", merah: "#be123c", ungu: "#9333ea", langit: "#0284c7" },
  // Rona [latar, teks] untuk lencana waktu, status dan petak ikon
  rona: {
    biru: ["#dbeafe", "#1e40af"], nila: ["#e0e7ff", "#3730a3"], kuning: ["#fef0b8", "#854d0e"], teal: ["#ccfbf1", "#115e59"],
    jingga: ["#ffe0c2", "#9a3412"], hijau: ["#d3f8df", "#166534"], merah: ["#ffe0e3", "#9f1239"], ungu: ["#efe4ff", "#6b21a8"], langit: ["#cdeefe", "#075985"], pekat: ["#2563eb", "#ffffff"],
  },
  primary: "#2563eb",
  primaryDk: "#1d4ed8",
  primaryLt: "#eff6ff",
  primaryGrad: "linear-gradient(135deg, #60a5fa 0%, #2563eb 60%, #1d4ed8 100%)",
  primaryShadow: "0 2px 10px rgba(37,99,235,0.35)",
  accent: "#3b82f6",
  danger: "#c81e1e",
  dangerLt: "#fef2f2",
  warning: "#f59e0b",
  warningLt: "#fff3cd",
  purple: "#8b5cf6",
  purpleLt: "#f5f3ff",
  green: "#10b981",
  greenLt: "#ecfdf5",
  blue: "#3b82f6",
  blueLt: "#eff6ff",
  bg: "#e9eef5",
  medan: "#fbfcfe",        // latar medan borang
  medanTepi: "#a9b7ca",
  card: "#ffffff",
  txt: "#0f172a",
  txtMuted: "#4b5a6e",
  border: "#d3dce8",
  shadow: "0 1px 3px rgba(15,23,42,0.06), 0 1px 2px rgba(15,23,42,0.04)",
  shadowMd: "0 4px 20px rgba(15,23,42,0.10)",
  gold: "#c9a227",
  navy: "#1e3a5f",
  navyDk: "#0f2340",
  navyTxt: "#1e3a5f", // navy sebagai WARNA TEKS/aksen (guna ini, bukan navy, untuk teks)
  orange: "#c2410c",
  orangeLt: "#fff7ed",
  // Token tambahan (ganti warna hex terus dalam UI)
  wa: "#25D366",           // WhatsApp (jenama)
  netral: "#94a3b8",       // kelabu neutral (latar pratonton, teks sekunder pada latar gelap)
  slate: "#374151",        // butang sekunder pada overlay gelap
  amber: "#b45309",        // teks amaran/anjakan (kontras lebih baik daripada #d97706)
  warningTxt: "#854d0e",   // teks pada lencana kuning (warningLt)
  greenTxt: "#15803d",     // teks/butang kejayaan (kontras cukup pada kad putih)
  greenBorder: "#86efac",
  purpleDk: "#7c3aed",     // butang ungu (poster)
  teal: "#0d9488",
  cyan: "#0891b2",
  hijauPadat: "#15803d",   // latar hijau dengan teks putih (sama dalam kedua-dua mod)
}

const darkTheme = {
  titik: { nila: "#a5b4fc", kuning: "#fbbf24", teal: "#2dd4bf", jingga: "#fb923c", hijau: "#4ade80", merah: "#fb7185", ungu: "#c084fc", langit: "#38bdf8" },
  rona: {
    biru: ["#1e3f73", "#bfdbfe"], nila: ["#34318a", "#d5dcff"], kuning: ["#5c3b05", "#fde68a"], teal: ["#0f4f4a", "#99f6e4"],
    jingga: ["#6d2a0c", "#fed7aa"], hijau: ["#14532d", "#bbf7d0"], merah: ["#7a1733", "#fecdd3"], ungu: ["#522585", "#e9d5ff"], langit: ["#075478", "#bae6fd"], pekat: ["#2563eb", "#ffffff"],
  },
  primary: "#60a5fa",
  primaryDk: "#3b82f6",
  primaryLt: "#1e3a5f",
  primaryGrad: "linear-gradient(135deg, #60a5fa 0%, #3b82f6 60%, #2563eb 100%)",
  primaryShadow: "0 2px 10px rgba(37,99,235,0.35)",
  accent: "#60a5fa",
  danger: "#f87171",
  dangerLt: "#450a0a",
  warning: "#fbbf24",
  warningLt: "#422006",
  purple: "#a78bfa",
  purpleLt: "#2e1065",
  green: "#34d399",
  greenLt: "#064e3b",
  blue: "#60a5fa",
  blueLt: "#1e3a5f",
  bg: "#0b1220",
  medan: "#0b1220",
  medanTepi: "#4d607c",
  card: "#1e293b",
  txt: "#f1f5f9",
  txtMuted: "#a9b6c9",
  border: "#3a4a62",
  shadow: "0 1px 3px rgba(0,0,0,0.3), 0 1px 2px rgba(0,0,0,0.2)",
  shadowMd: "0 4px 20px rgba(0,0,0,0.4)",
  gold: "#c9a227",
  navy: "#27548c",
  navyDk: "#0f2340",
  navyTxt: "#93c5fd",
  orange: "#fb923c",
  orangeLt: "#431407",
  wa: "#25D366",
  netral: "#94a3b8",
  slate: "#374151",
  amber: "#fbbf24",
  warningTxt: "#fcd34d",
  greenTxt: "#34d399",
  greenBorder: "#065f46",
  purpleDk: "#7c3aed",
  teal: "#14b8a6",
  cyan: "#22d3ee",
  hijauPadat: "#15803d",
}

// Skala tipografi rujukan — sama dengan Idariq (TIPO). Guna untuk kod BAHARU/ubahsuai,
// bukan migrasi paksa semua fontSize inline sedia ada. Nilai paling kecil sengaja 11px:
// teks 9–10px (banyak dalam kod lama) terlalu kecil untuk dibaca di telefon.
const TIPO = {
  angkaBesar: { fontSize: 36, fontWeight: "800", lineHeight: 1.1 },
  tajuk: { fontSize: 20, fontWeight: "800", lineHeight: 1.2 },
  tajukKad: { fontSize: 15, fontWeight: "700", lineHeight: 1.3 },
  labelSeksyen: { fontSize: 12, fontWeight: "700", lineHeight: 1.4, letterSpacing: "0.02em" },
  badan: { fontSize: 13, fontWeight: "500", lineHeight: 1.5 },
  badanKuat: { fontSize: 13, fontWeight: "700", lineHeight: 1.5 },
  label: { fontSize: 11, fontWeight: "600", lineHeight: 1.4 },
}

// Skala saiz ikon rujukan.
const IKON = { lencana: 12, senarai: 14, tajukKad: 18, aksi: 20, kosong: 36 }

// Saiz sasaran sentuh minimum (px) — pedoman WCAG/Apple untuk butang di telefon.
const SASARAN_SENTUH = 44

/** @deprecated Guna useTheme() untuk warna dinamik; kekal untuk halaman
 *  awam (LaporanBendahari) yang tiada ThemeProvider. */
const C = lightTheme

export { WAKTU_RONA, C, lightTheme, darkTheme, TIPO, IKON, SASARAN_SENTUH }
