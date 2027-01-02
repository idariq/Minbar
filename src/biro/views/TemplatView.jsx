import { useState } from "react"
import { ChevronDown, ChevronUp, Plus, Repeat, Trash2 } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import BarTajuk from "../../components/layout/BarTajuk.jsx"
import BarisTindakan from "../../components/ui/BarisTindakan.jsx"
import { Baris, BarisPilih } from "../../components/ui/Borang.jsx"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import Lungsur from "../../components/ui/Lungsur.jsx"
import { WAKTU_OPTS } from "../konstanta.js"
import { cariPenceramahDalam, ikonSlot } from "../slot.js"
import BorangTemplat from "./BorangTemplat.jsx"
import { useKeping } from "./keping.js"
import { MukaKuliah } from "./Muka.jsx"

const HARI = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"]
// "Ustaz Hj. Mohamad bin Abdullah" → "Ustaz Hj. Mohamad"
const namaPendek = n => n.replace(/\s+bin(ti)?\s+.+$/i, "").trim().split(/\s+/).slice(0, 3).join(" ")

/** Satu kuliah tetap sebagai kepingan berwarna: muka dan nama penceramah; `children` = senarai minggu apabila dibuka. */
function KepingTetap({ grup, gambar, terbuka, amaran, onTogol, children }) {
  const { C } = useTheme()
  const { kad, jalur, label } = useKeping({ waktu: grup.waktu, jenisProgram: grup.minggu[0]?.jenisProgram || "" })
  const penuh = [...new Set(grup.minggu.map(m => m.penceramah).filter(Boolean))]
  // Satu muka bagi setiap penceramah, atau satu ikon bagi program Pegawai Bertugas yang sama
  const muka = [...new Map(grup.minggu.filter(m => m.penceramah).map(m => ({ ...m, waktu: grup.waktu })).map(s => [ikonSlot(s) || s.penceramah, s])).entries()].slice(0, 2)
  const nama = penuh.map(namaPendek), lebih = nama.length - 2
  const Anak = terbuka ? ChevronUp : ChevronDown
  return (
    <div style={{ ...kad, margin: "0 -6px 10px", padding: "0 14px 0 18px" }}>
      <span aria-hidden="true" style={jalur} />
      <button type="button" aria-expanded={terbuka} onClick={onTogol} style={{ width: "100%", minHeight: 78, display: "flex", alignItems: "center", gap: 12, padding: "12px 0", border: "none", background: "none", color: C.txt, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={label}>{grup.waktu}</span>
          <span style={{ display: "block", fontSize: 16, fontWeight: "700", lineHeight: 1.35 }}>{nama.slice(0, 2).join(", ") || "Belum ada penceramah"}{lebih > 0 && ` dan ${lebih} lagi`}</span>
          {amaran.map(t => <span key={t} style={{ display: "block", fontSize: 14, lineHeight: 1.4, fontWeight: "600", color: C.warningTxt, marginTop: 2 }}>{t}</span>)}
        </span>
        <span style={{ display: "flex", flexShrink: 0 }}>{muka.map(([kunci, s], i) => <span key={kunci} style={{ marginLeft: i ? -7 : 0 }}><MukaKuliah slot={s} url={gambar(s.penceramah)} saiz={42} /></span>)}</span>
        <Anak size={20} color={C.txtMuted} aria-hidden="true" style={{ flexShrink: 0 }} />
      </button>
      {terbuka && <div className="kumpulan" style={{ margin: "0 -4px 14px", padding: "0 12px", borderRadius: 14, background: C.card, boxShadow: C.shadow }}>{children}</div>}
    </div>
  )
}

/** Templat mingguan: kuliah tetap ikut hari dan waktu. Tekan kuliah untuk lihat setiap minggu, tekan minggu untuk ubah. */
export default function TemplatView({ senaraiProgram, samakanSemuaMinggu, gantiPenceramahTemplat, kembaliTemplat, cariPenceramah, kemasTemplatSlot, padamTemplatGrup, padamTemplatMinggu, sahkan, semPenceramah, setTemplFormGrup, setTemplatExpandGrup, simpanTemplat, tambahTemplatGrup, tambahTemplatMinggu, templFormGrup, templatData, templatExpandGrup, templatUbah }) {
  const { C } = useTheme()
  const [edit, setEdit] = useState(null)     // { g, m }: minggu yang sedang diubah
  const [helai, setHelai] = useState(null)   // "tambah" | "ganti"
  const [lama, setLama] = useState("")
  const [baru, setBaru] = useState("")
  const [menyimpan, setMenyimpan] = useState(false)
  const aktifNama = semPenceramah.filter(x => x.aktif).map(x => x.nama).sort((a, b) => a.localeCompare(b))
  const namaAktif = new Set(aktifNama)
  const dalamTemplat = [...new Set(templatData.flatMap(g => g.minggu.map(m => m.penceramah)).filter(Boolean))].sort((a, b) => a.localeCompare(b))
  const grup = edit && templatData[edit.g]
  const minggu = grup?.minggu[edit.m]
  const gambar = n => cariPenceramahDalam(semPenceramah, n)?.gambar_url

  async function samakan() {
    if (!(await sahkan({ tajuk: "Samakan semua minggu?", mesej: `Butiran Minggu ${minggu.ke} disalin ke ${grup.minggu.length - 1} minggu lain (${grup.hari}, ${grup.waktu}).`, labelYa: "Samakan" }))) return
    samakanSemuaMinggu(edit.g, edit.m); setEdit(null)
  }
  async function padamMinggu() {
    if (!(await sahkan({ tajuk: "Padam minggu ini?", mesej: `Minggu ${minggu.ke}: ${grup.hari}, ${grup.waktu}`, labelYa: "Padam", bahaya: true }))) return
    setEdit(null); padamTemplatMinggu(edit.g, edit.m)
  }
  async function ganti() {
    const n = templatData.reduce((a, g) => a + g.minggu.filter(m => m.penceramah === lama).length, 0)
    if (!(await sahkan({ tajuk: "Ganti penceramah?", mesej: `${lama} diganti dengan ${baru} pada ${n} kuliah dalam templat.`, labelYa: "Ganti" }))) return
    gantiPenceramahTemplat(lama, baru); setLama(""); setBaru(""); setHelai(null)
  }
  async function simpan() {
    setMenyimpan(true)
    try { await simpanTemplat() } finally { setMenyimpan(false) }
  }

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: C.bg }}>
      <BarTajuk tajuk="Templat mingguan" sub={templatUbah ? "Belum disimpan" : "Bulan baharu dijana daripada sini"} onKembali={kembaliTemplat} />
      <div style={{ flex: 1, overflowY: "auto", padding: "0 20px 32px" }}>
        {templatData.map((g, gIdx) => {
          const kunci = `${g.hari}-${g.waktu}`
          const terbuka = !!templatExpandGrup[kunci]
          const kosong = g.minggu.filter(m => !m.penceramah).length
          const asing = g.minggu.filter(m => m.penceramah && !namaAktif.has(m.penceramah)).length
          return (
            <div key={kunci} id={`tmpl-${kunci}`} style={{ scrollMarginTop: 8 }}>
              {(gIdx === 0 || templatData[gIdx - 1].hari !== g.hari) && <h2 style={{ fontSize: 17, fontWeight: "700", lineHeight: 1.4, color: C.txt, margin: "20px 0 8px" }}>{g.hari}</h2>}
              <KepingTetap grup={g} gambar={gambar} terbuka={terbuka} onTogol={() => setTemplatExpandGrup(x => ({ ...x, [kunci]: !terbuka }))}
                amaran={[kosong > 0 && kosong < g.minggu.length && `${kosong} minggu belum diisi`, asing > 0 && `${asing} minggu perlu semak penceramah`].filter(Boolean)}>
                <div>
                  <div className="kumpulan">
                    {g.minggu.map((m, mIdx) => <BarisPilih key={mIdx} kiri={<MukaKuliah slot={{ ...m, waktu: g.waktu }} url={gambar(m.penceramah)} saiz={44} />} tajuk={m.penceramah || "Belum ada penceramah"} sub={[`Minggu ${m.ke}`, m.jenisProgram || m.pengisian, m.muslimat && "HELWA"].filter(Boolean).join(", ")} onClick={() => setEdit({ g: gIdx, m: mIdx })} />)}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", borderTop: `1px solid ${C.border}` }}>
                    <Butang varian="hantu" ikon={Plus} penuh={false} onClick={() => tambahTemplatMinggu(gIdx)} style={{ color: C.navyTxt, fontSize: 15, padding: 0 }}>Tambah minggu</Butang>
                    <Butang varian="hantu" ikon={Trash2} penuh={false} onClick={async () => { if (await sahkan({ tajuk: "Padam kuliah tetap ini?", mesej: `${g.hari}, ${g.waktu}: semua ${g.minggu.length} minggu akan dibuang daripada templat.`, labelYa: "Padam", bahaya: true })) padamTemplatGrup(gIdx) }} style={{ color: C.danger, fontSize: 15, padding: 0 }}>Padam</Butang>
                  </div>
                </div>
              </KepingTetap>
            </div>
          )
        })}
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 20 }}>
          <Butang varian="sekunder" ikon={Plus} onClick={() => setHelai("tambah")} style={{ background: C.card, color: C.navyTxt }}>Tambah kuliah tetap</Butang>
          {dalamTemplat.length > 0 && <Butang varian="sekunder" ikon={Repeat} onClick={() => setHelai("ganti")} style={{ background: C.card, color: C.navyTxt }}>Ganti penceramah</Butang>}
        </div>
      </div>
      {templatUbah && <BarisTindakan onBatal={kembaliTemplat} batalLabel="Tutup" onSimpan={simpan} memuat={menyimpan} simpanLabel={menyimpan ? "Menyimpan…" : "Simpan templat"} />}

      {minggu && <BorangTemplat {...{ grup, aktifNama, cariPenceramah }} senaraiProgram={senaraiProgram} m={minggu} onUbah={patch => Object.entries(patch).forEach(([k, v]) => kemasTemplatSlot(edit.g, edit.m, k, v))} onSamakan={samakan} onPadam={padamMinggu} onTutup={() => setEdit(null)} />}
      {helai === "tambah" && (
        <Helaian tajuk="Tambah kuliah tetap" onTutup={() => setHelai(null)}>
          <Baris label="Hari"><Lungsur label="Hari" nilai={templFormGrup.hari} onUbah={v => setTemplFormGrup(x => ({ ...x, hari: v }))} pilihan={HARI} /></Baris>
          <Baris label="Waktu"><Lungsur label="Waktu" nilai={templFormGrup.waktu} onUbah={v => setTemplFormGrup(x => ({ ...x, waktu: v }))} pilihan={WAKTU_OPTS} /></Baris>
          <Butang onClick={() => { setHelai(null); tambahTemplatGrup() }}>Tambah</Butang>
        </Helaian>
      )}
      {helai === "ganti" && (
        <Helaian tajuk="Ganti penceramah" sub="Tukar seorang penceramah di seluruh templat sekali gus." onTutup={() => setHelai(null)}>
          <Baris label="Penceramah sekarang"><Lungsur label="Penceramah sekarang" nilai={lama} onUbah={setLama} kosong="Pilih penceramah" pilihan={dalamTemplat} /></Baris>
          <Baris label="Diganti dengan"><Lungsur cari label="Diganti dengan" nilai={baru} onUbah={setBaru} kosong="Pilih penceramah" pilihan={aktifNama.filter(n => n !== lama)} /></Baris>
          <Butang disabled={!lama || !baru || lama === baru} onClick={ganti}>Ganti</Butang>
        </Helaian>
      )}
    </div>
  )
}
