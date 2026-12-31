import { useState } from "react"
import { CalendarDays, Image, MessageCircle, MoonStar } from "lucide-react"
import Butang from "../../components/ui/Butang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import { janaJadualAsar } from "../../biro/jana/jadualAsar.js"
import { janaJadualCetak } from "../../biro/jana/jadualCetak.js"
import { janaJadualWA } from "../../biro/jana/jadualWa.js"
import { janaPosterId } from "../../biro/jana/poster.js"
import { janaPosterMalam, janaPosterSemuaMalam } from "../../biro/jana/posterQiam.js"
import { QIAM } from "../../biro/konstanta.js"
import { qiamLalai, ramadanBulan } from "../../biro/musim.js"
import { isoHariIni } from "../../biro/ringkasan.js"
import { LABEL_POSTER, butiranSlot, ditangguh, jenisPoster, masaSlot, namaSebenar, pengisianSlot } from "../../biro/slot.js"
import { hariDari, tarikhKeISO, tarikhPenuh } from "../../biro/tarikh.js"
import { BarisKongsi, PilihMingguWa } from "../../biro/views/Kongsi.jsx"
import PosterProgram from "../../biro/views/PosterProgram.jsx"

/** Poster dan jadual untuk dimuat turun dalam pautan Pengerusi. Lihat sahaja: poster sama seperti yang disediakan biro, tanpa kad jemputan dan kewangan.
 *  `pilih` = { rekod, slot } (satu kuliah) atau { rekod } (Kongsi). `alat` = useAlatPoster. */
export default function PosterPortal({ alat, pilih: { rekod, slot }, onTutup }) {
  const { C } = useTheme()
  const { notis } = useUi()
  const [menjana, setMenjana] = useState(null)
  const [poster, setPoster] = useState(null)
  const [wa, setWa] = useState(false)
  const { data, bulan } = rekod, hariIni = isoHariIni()
  const getPengisian = s => pengisianSlot(s, alat.aktif)
  const getMasaSlot = s => masaSlot(s, { data, pengisian: getPengisian(s), masaWaktu: alat.masaWaktu, masaProgram: alat.masaProgram })
  const asas = { masjid: data.masjid || undefined, semPenceramah: alat.penceramah, setPratontonPoster: setPoster }
  const ruj = { ...asas, bulanAktif: rekod, data, getMasaSlot, getPengisian, notis, setCetakLoading: () => {} }

  async function jana(kunci, kerja) {
    if (menjana) return
    setMenjana(kunci)
    try { await kerja() } catch (e) {
      console.error("Ralat poster portal:", e)
      notis("Gambar tidak dapat dibuka. Semak sambungan internet, kemudian cuba lagi.")
    } finally { setMenjana(null) }
  }
  function janaKuliah() {
    const pengisian = getPengisian(slot), masa = getMasaSlot(slot)
    if (slot.waktu === QIAM && !ditangguh(slot)) return janaPosterMalam({ ...asas, tajukMalam: pengisian, iso: tarikhKeISO(slot.tarikh, bulan), imam: namaSebenar(slot), masa, tentatif: (alat.musim?.qiam || qiamLalai()).tentatif })
    return janaPosterId({ ...ruj, getPengisian: () => pengisian }, { ...slot, penceramah: namaSebenar(slot) }, data.minggu.findIndex(m => m.slots?.some(s => s.id === slot.id)) + 1)
  }

  const gambar = <PosterProgram lihat poster={poster} onTutup={() => setPoster(null)} />
  if (slot) {
    const iso = tarikhKeISO(slot.tarikh, bulan), { tajuk, sub } = butiranSlot(slot, alat.aktif), jenis = jenisPoster(slot, iso || "", hariIni, alat.penceramah), masa = getMasaSlot(slot)
    return <>
      <Helaian atas={slot.waktu} tajuk={tajuk} sub={[iso && `${hariDari(iso)}, ${tarikhPenuh(iso)}`, masa].filter(Boolean).join(", ")} onTutup={onTutup}>
        {sub && <p style={{ margin: 0, fontSize: 16, lineHeight: 1.45, color: C.txt }}>{sub}</p>}
        {jenis ? <Butang ikon={Image} disabled={!!menjana} onClick={() => jana("poster", janaKuliah)}>{menjana ? "Menyediakan poster…" : LABEL_POSTER[jenis]}</Butang>
          : <p style={{ margin: 0, fontSize: 16, lineHeight: 1.45, color: C.txtMuted }}>Belum ada poster untuk kuliah ini.</p>}
      </Helaian>
      {gambar}
    </>
  }
  const ramadan = ramadanBulan(bulan, alat.musim), baris = { menjana }
  return <>
    {wa ? <PilihMingguWa {...{ data, bulan, hariIni, menjana }} onPilih={(kunci, m) => jana(kunci, () => janaJadualWA(ruj, m))} onTutup={() => setWa(false)} /> : (
      <Helaian tajuk="Kongsi" sub={rekod.label} onTutup={onTutup}>
        <div>
          <BarisKongsi {...baris} kunci="wa" ikon={MessageCircle} rona="hijau" tajuk="Jadual untuk WhatsApp" huraian="Satu gambar untuk satu minggu" onClick={() => setWa(true)} />
          {ramadan && <BarisKongsi {...baris} kunci="asar" ikon={MoonStar} rona="jingga" tajuk="Kuliah Asar Ramadan" huraian="Satu gambar untuk sebulan Ramadan" onClick={() => jana("asar", () => janaJadualAsar({ ...asas, musim: alat.musim }))} />}
          {ramadan && alat.musim.qiam && <BarisKongsi {...baris} kunci="qiam" ikon={MoonStar} rona="ungu" tajuk="Qiamullail" huraian="Satu gambar untuk semua malam" onClick={() => jana("qiam", () => janaPosterSemuaMalam({ ...asas, musim: alat.musim }))} />}
          <BarisKongsi {...baris} kunci="a2" ikon={CalendarDays} rona="biru" tajuk="Jadual A2" huraian="Untuk papan kenyataan" onClick={() => jana("a2", () => janaJadualCetak(ruj))} />
        </div>
        <p style={{ margin: 0, display: "flex", gap: 10, fontSize: 16, lineHeight: 1.45, color: C.txtMuted }}><Image size={20} aria-hidden="true" style={{ flexShrink: 0 }} /> Untuk poster, tekan kuliah itu dalam jadual.</p>
      </Helaian>
    )}
    {gambar}
  </>
}
