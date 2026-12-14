// Skala tipografi Biro/Minbar (diselaraskan dengan Idariq `TIPO`). Guna untuk kod baharu/ubahsuai:
//   style={{ ...TIPO.badan, color: C.txt }}
// Saiz minimum teks kandungan = 12px; 11px hanya untuk label kecil; 10px hanya lencana.
export const TIPO = {
  angkaBesar: { fontSize: 40, fontWeight: "800", lineHeight: 1 },
  angkaSederhana: { fontSize: 28, fontWeight: "800", lineHeight: 1.15 },
  tajuk: { fontSize: 20, fontWeight: "800", lineHeight: 1.2 },
  tajukKad: { fontSize: 15, fontWeight: "700", lineHeight: 1.3 },
  labelSeksyen: { fontSize: 12, fontWeight: "700", lineHeight: 1.4, letterSpacing: "0.02em" },
  badan: { fontSize: 13, fontWeight: "500", lineHeight: 1.5 },
  badanKuat: { fontSize: 13, fontWeight: "700", lineHeight: 1.5 },
  label: { fontSize: 12, fontWeight: "600", lineHeight: 1.4 },
  kecil: { fontSize: 11, fontWeight: "700", lineHeight: 1.3 },
}
