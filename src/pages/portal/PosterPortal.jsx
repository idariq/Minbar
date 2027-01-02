import { useState } from "react"
import { CalendarDays, Image, MoonStar } from "lucide-react"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import { janaJadualAsar } from "../../biro/jana/jadualAsar.js"
import { janaJadualCetak } from "../../biro/jana/jadualCetak.js"
import { janaPosterId } from "../../biro/jana/poster.js"
import { janaPosterMalam, janaPosterSemuaMalam } from "../../biro/jana/posterQiam.js"
import { QIAM } from "../../biro/konstanta.js"
import { qiamLalai, musimKongsi } from "../../biro/musim.js"
import { duaBulan, isoHariIni } from "../../biro/ringkasan.js"
import { butiranTugas } from "../../biro/programPegawai.js"
import { LABEL_POSTER, ditangguh, jenisPoster, masaSlot, namaSebenar, pengisianSlot } from "../../biro/slot.js"
import { hariDari, tarikhKeISO, tarikhPenuh } from "../../biro/tarikh.js"
import { BarisKongsi, TanyaBulan } from "../../biro/views/Kongsi.jsx"
import PosterProgram from "../../biro/views/PosterProgram.jsx"
import { supabase } from "../../supabase.js"

/** Poster dan jadual untuk dimuat turun dalam pautan Pengerusi. Lihat sahaja: poster sama seperti yang disediakan biro, tanpa kad jemputan dan kewangan.
 *  `pilih` = { rekod, slot } (satu kuliah) atau { rekod, senarai } (Kongsi; senarai = semua bulan). `alat` = useAlatPoster. `program` = program yang dikendalikan imam dan bilal (useJadualSaya). */
export default function PosterPortal({ token, pin, alat, program = [], pilih: { rekod, slot, senarai }, onTutup }) {
  const { C } = useTheme()
  const { notis } = useUi()
  const [menjana, setMenjana] = useState(null)
  const [poster, setPoster] = useState(null)
  const [tanya, setTanya] = useState(false) // Jadual A2: "Untuk bulan mana?"
  const { data, bulan } = rekod, hariIni = isoHariIni()
  const tugas = s => program.find(x => x.slot && x.slot === s.id)
  const getPengisian = s => pengisianSlot(s, alat.aktif)
  const masaDalam = data => s => masaSlot(s, { data, pengisian: getPengisian(s), masaWaktu: alat.masaWaktu, masaProgram: alat.masaProgram })
  const getMasaSlot = masaDalam(data)
  const asas = { masjid: data.masjid || undefined, semPenceramah: alat.penceramah, setPratontonPoster: setPoster }
  const ruj = { ...asas, bulanAktif: rekod, data, getMasaSlot, getPengisian, getKendali: s => tugas(s)?.kendali, notis, setCetakLoading: () => {} }

  async function jana(kunci, kerja) {
    if (menjana) return
    setMenjana(kunci)
    try { await kerja() } catch (e) {
      console.error("Ralat poster portal:", e)
      notis("Gambar tidak dapat dibuka. Semak sambungan internet, kemudian cuba lagi.")
    } finally { setMenjana(null) }
  }
  const janaA2 = (b, kunci) => jana(kunci, async () => {
    let r = rekod
    if (b.id !== rekod.id) {
      const hasil = await supabase.rpc("portal_jadual", { p_token: token, p_pin: pin || null, p_bulan_id: b.id })
      if (hasil.error || !hasil.data) throw hasil.error || new Error("kosong")
      r = hasil.data
    }
    await janaJadualCetak({ ...ruj, bulanAktif: r, data: r.data, getMasaSlot: masaDalam(r.data) })
  })
  function janaKuliah() {
    const pengisian = getPengisian(slot), masa = getMasaSlot(slot)
    if (slot.waktu === QIAM && !ditangguh(slot)) return janaPosterMalam({ ...asas, tajukMalam: pengisian, iso: tarikhKeISO(slot.tarikh, bulan), imam: namaSebenar(slot), masa, tentatif: (alat.musim?.qiam || qiamLalai()).tentatif })
    return janaPosterId({ ...ruj, getPengisian: () => pengisian }, { ...slot, penceramah: namaSebenar(slot) }, data.minggu.findIndex(m => m.slots?.some(s => s.id === slot.id)) + 1)
  }

  const gambar = <PosterProgram lihat poster={poster} onTutup={() => setPoster(null)} />
  if (slot) {
    const iso = tarikhKeISO(slot.tarikh, bulan), { tajuk, sub } = butiranTugas(slot, alat.aktif, tugas(slot)?.kendali, tugas(slot)), jenis = jenisPoster(slot, iso || "", hariIni, alat.penceramah), masa = getMasaSlot(slot)
    return <>
      <Helaian atas={slot.waktu} tajuk={tajuk} sub={[iso && `${hariDari(iso)}, ${tarikhPenuh(iso)}`, masa].filter(Boolean).join(", ")} onTutup={onTutup}>
        {sub && <p style={{ margin: 0, fontSize: 16, lineHeight: 1.45, color: C.txt }}>{sub}</p>}
        {jenis ? <Butang ikon={Image} disabled={!!menjana} onClick={() => jana("poster", janaKuliah)}>{menjana ? "Menyediakan poster…" : LABEL_POSTER[jenis]}</Butang>
          : <p style={{ margin: 0, fontSize: 16, lineHeight: 1.45, color: C.txtMuted }}>Belum ada poster untuk kuliah ini.</p>}
      </Helaian>
      {gambar}
    </>
  }
  const ramadan = musimKongsi(hariIni, alat.musim), baris = { menjana }, dua = duaBulan(senarai, bulan, hariIni)
  return <>
    {tanya && dua ? <TanyaBulan tajuk="Jadual A2" senarai={dua} menjana={menjana} onPilih={b => janaA2(b, b.id)} onTutup={() => setTanya(false)} /> : (
      <Helaian tajuk="Kongsi" sub={rekod.label} onTutup={onTutup}>
        <div>
          {ramadan && <BarisKongsi {...baris} kunci="asar" ikon={MoonStar} rona="jingga" tajuk="Kuliah Asar Ramadan" huraian="Satu gambar untuk sebulan Ramadan" onClick={() => jana("asar", () => janaJadualAsar({ ...asas, musim: alat.musim }))} />}
          {ramadan && alat.musim.qiam && <BarisKongsi {...baris} kunci="qiam" ikon={MoonStar} rona="ungu" tajuk="Qiamullail" huraian="Satu gambar untuk semua malam" onClick={() => jana("qiam", () => janaPosterSemuaMalam({ ...asas, musim: alat.musim }))} />}
          <BarisKongsi {...baris} kunci="a2" ikon={CalendarDays} rona="biru" tajuk="Jadual A2" huraian="Untuk papan kenyataan dan WhatsApp" onClick={() => (dua ? setTanya(true) : janaA2(rekod, "a2"))} />
        </div>
        <p style={{ margin: 0, display: "flex", gap: 10, fontSize: 16, lineHeight: 1.45, color: C.txtMuted }}><Image size={20} aria-hidden="true" style={{ flexShrink: 0 }} /> Untuk poster, tekan kuliah itu dalam jadual.</p>
      </Helaian>
    )}
    {gambar}
  </>
}
