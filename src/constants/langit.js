// Rona langit kepala skrin, sepadan dengan poster (biro/jana/ronaPoster.js).
// latar = kepala tinggi; bar = kepala nipis (kekal gelap supaya teks putih jelas); atas = bar status telefon; lapis = tepi kertas.
/** Warna lapisan kertas kedua di tepi kepala skrin, helaian dan kotak dialog. */
export const lapisKertas = langit => LANGIT[langit].lapis

export const LANGIT = {
  fajar: { atas: "#14215a", latar: "linear-gradient(#14215a 0%, #2f4590 40%, #8d74a0 72%, #eba386 100%)", bar: "linear-gradient(#14215a, #54558f)", awan: ["#b9aace", "#d9b9c4"], lapis: "#ffd9c2", malam: true },
  siang: { atas: "#07609a", latar: "linear-gradient(#07609a 0%, #0c76b4 45%, #4db5e6 80%, #a3dcf7 100%)", bar: "linear-gradient(#07609a, #0f7ab8)", awan: ["#cfeaf8", "#ffffff"], lapis: "#d6f0ff" },
  petang: { atas: "#9a3f08", latar: "linear-gradient(#9a3f08 0%, #c4600c 42%, #eda03c 78%, #fbd283 100%)", bar: "linear-gradient(#9a3f08, #b45309)", awan: ["#ffd9ac", "#fff1dc"], lapis: "#ffe2c2" },
  senja: { atas: "#2b1145", latar: "linear-gradient(#2b1145 0%, #7d2352 48%, #d4563c 82%, #f08a3c 100%)", bar: "linear-gradient(#2b1145, #a03a4c)", awan: ["#c46a78", "#f0a07a"], lapis: "#ffcf9e", malam: true, bulan: true },
  malam: { atas: "#0b1437", latar: "linear-gradient(#0b1437 0%, #1a2c6c 60%, #35489a 100%)", bar: "linear-gradient(#0b1437, #263a80)", awan: ["#5968ab", "#7f8cc4"], lapis: "#c3cdf5", malam: true, bulan: true },
}
