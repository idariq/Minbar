import { Copy, Trash2 } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { Baris, Tanda } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import Medan from "../../components/ui/Medan.jsx"
import { DEFAULT_PROGRAM, PROGRAM_OPTS } from "../konstanta.js"
import { kitabTeks } from "../program.js"
import { bolehSarapan, bolehTasbih, ubahanProgram } from "../templat.js"

const teksPengisian = x => [x.pengisian, kitabTeks(x)].filter(Boolean).join(" – ")

/** Borang satu minggu dalam templat. `onUbah(patch)` mengubah templat serta-merta; templat disimpan melalui bar Simpan. */
export default function BorangTemplat({ grup, m, aktifNama, cariPenceramah, onUbah, onSamakan, onPadam, onTutup }) {
  const { C } = useTheme()
  const profil = cariPenceramah(m.penceramah)
  const senarai = (profil?.pengisian_list || []).filter(teksPengisian).map(teksPengisian)
  const asing = m.penceramah && !aktifNama.includes(m.penceramah)

  function pilihPenceramah(nama) {
    const p = cariPenceramah(nama)
    const pg = (p?.pengisian_list || []).filter(teksPengisian).map(teksPengisian)
    onUbah({ penceramah: nama, idPenceramah: p?.id || "", ...(pg.length === 1 ? { pengisian: pg[0] } : pg.length > 1 ? { pengisian: "" } : {}) })
  }
  const nombor = (label, kunci) => <Medan label={label} jarak={0} type="number" inputMode="numeric" min={0} value={m[kunci]} onFocus={e => e.target.select()} onChange={e => onUbah({ [kunci]: Number(e.target.value) || 0 })} />
  const sarapan = bolehSarapan(grup.waktu, m.jenisProgram)

  return (
    <Helaian atas={`${grup.hari}, ${grup.waktu}`} tajuk={`Minggu ${m.ke}`} onTutup={onTutup}>
      <Baris label="Penceramah" petunjuk={asing ? "Penceramah ini tidak aktif atau tiada dalam senarai. Pilih yang lain." : null}>
        <Lungsur cari label="Penceramah" tajuk="Pilih penceramah" nilai={m.penceramah || ""} onUbah={pilihPenceramah}
          pilihan={[{ nilai: "", label: "Belum dipilih" }, ...(asing ? [{ nilai: m.penceramah, label: m.penceramah }] : []), ...aktifNama]} />
      </Baris>
      <Baris label="Jenis program">
        <Lungsur label="Jenis program" nilai={m.jenisProgram || ""} onUbah={v => onUbah({ jenisProgram: v, ...ubahanProgram(v) })} pilihan={[{ nilai: "", label: DEFAULT_PROGRAM[grup.waktu] || "Program biasa" }, ...PROGRAM_OPTS]} />
      </Baris>
      {senarai.length === 1 ? <Baris label="Pengisian"><div style={{ fontSize: 16, lineHeight: 1.45, color: C.txt }}>{senarai[0]}</div></Baris>
        : senarai.length > 1 ? <Baris label="Pengisian"><Lungsur label="Pengisian" tajuk="Pilih pengisian" nilai={m.pengisian} onUbah={v => onUbah({ pengisian: v })} pilihan={[{ nilai: "", label: "Belum dipilih" }, ...senarai]} /></Baris>
          : <Medan label="Pengisian" jarak={0} value={m.pengisian} placeholder="Tajuk atau kitab" onChange={e => onUbah({ pengisian: e.target.value })} />}
      <div style={{ display: "grid", gridTemplateColumns: sarapan ? "repeat(2, minmax(0, 1fr))" : "1fr", gap: 12 }}>
        {nombor("Saguhati (RM)", "kadar")}
        {sarapan && nombor("Sarapan (RM)", "sarapan")}
      </div>
      <Medan label="Masa" jarak={0} value={m.masaKustom || ""} placeholder="cth: 8.30 – 9.30 pagi" petunjuk="Jika kosong, masa tidak dipaparkan." onChange={e => onUbah({ masaKustom: e.target.value })} />
      {(m.jenisProgram === "Kelas Muslimat" || m.muslimat) && <Tanda label="Saguhati diuruskan HELWA (RM 100)" nilai={m.muslimat} onUbah={v => onUbah({ muslimat: v })} />}
      {bolehTasbih(grup.waktu, m.jenisProgram) && <Tanda label="Ada solat tasbih sebelum kuliah" nilai={m.solatTasbih} onUbah={v => onUbah({ solatTasbih: v })} />}
      <Butang onClick={onTutup}>Siap</Butang>
      {grup.minggu.length > 1 && <Butang varian="sekunder" ikon={Copy} onClick={onSamakan} style={{ color: C.navyTxt }}>Samakan ke semua minggu</Butang>}
      <Butang varian="hantu" ikon={Trash2} onClick={onPadam} style={{ color: C.danger, fontSize: 15 }}>Padam minggu ini</Butang>
    </Helaian>
  )
}
