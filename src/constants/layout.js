// Tinggi bar navigasi bawah (66px + kawasan selamat peranti) — kongsi supaya elemen terapung/melekat kekal di atasnya.
export const RUANG_NAV = "calc(66px + env(safe-area-inset-bottom))"

// Pautan peribadi, paparan papan: papan sahaja yang ditatal; pada skrin yang sangat pendek halaman kekal boleh ditatal
export const PENUH_SKRIN = { boxSizing: "border-box", height: "max(100svh, 560px)" }
export const ISI_PAPAN = { flex: 1, minHeight: 0, display: "flex", flexDirection: "column", paddingBottom: 0 }
