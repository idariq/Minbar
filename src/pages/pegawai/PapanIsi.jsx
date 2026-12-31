import { useEffect, useRef, useState } from "react"
import { Ban, Check, RotateCw, Save, Smartphone, Undo2, UserX, X } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import { useUi } from "../../context/UiContext.jsx"
import { useKembaliSistem } from "../../hooks/useKembaliSistem.js"
import { useSkrinLebar } from "../../hooks/useSkrinLebar.js"
import IkonPegawai from "./IkonPegawai.jsx"
import GelungMinggu from "./GelungMinggu.jsx"
import { gayaLabel, gayaMagnet } from "../../biro/magnet.js"
import { NAMA_WAKTU, PERANAN, diganti, gantiAuto, kuota, mingguPaparan, namaPapan, semuaPegawai, warnaMagnet } from "../../biro/pegawai.js"
import { ayatOrang, pemeriksa } from "../../biro/tidakDapat.js"
import { giliran, timData } from "../../biro/timPegawai.js"
import { tarikhPenuh } from "../../biro/tarikh.js"
import Lungsur from "../../components/ui/Lungsur.jsx"
import TabBaris from "../../components/ui/TabBaris.jsx"

const HARI = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"]
const SINGKAT = ["Ahd", "Isn", "Sel", "Rab", "Kha", "Jum", "Sab"]
const labelPeranan = Object.fromEntries(PERANAN)

/** Papan magnet yang boleh terus diisi: pilih satu nama, kemudian tekan kotak (satu waktu) atau tarikh (lima waktu).
 *  Skrin lebar: sebulan penuh, imam dan bilal bersebelahan. Telefon: seminggu, satu peranan pada satu masa; leret ke atas/bawah untuk minggu lain.
 *  Tekan sekali lagi dengan nama yang sama = kosongkan (rancangan), atau kembali kepada nama asal (sudah dikunci).
 *  `onIsi([{ id, nama }], peranan)`. "Tidak hadir" (nama kosong, sudah dikunci sahaja) = isi pengganti mengikut `gantiAuto`.
 *  Di telefon seminggu muat tanpa menatal: tinggi kotak ikut ruang yang ada. `children` di bawah kotak.
 *  `lintang` = hasil useLintang: telefon boleh dipusing melintang untuk mengisi satu baris papan penuh (Ahad–Sabtu, imam dan bilal).
 *  `onSimpan` hanya diberi apabila ada perubahan yang belum disimpan.
 *  `portal` = diisi oleh Imam 1 / Bilal 1: nama dalam giliran sahaja, disimpan sendiri. `hanya` = satu-satunya peranan yang boleh diubah;
 *  peranan yang satu lagi tetap kelihatan (di telefon: nama kecil di bawah kotak).
 *  `tidakDapat` = [{ nama, tarikh, waktu }]: waktu yang ditanda pegawai sendiri. Di portal nama itu tidak boleh diletakkan; pentadbir diberi amaran sahaja.
 *  `onButiran(id)`: tekan kotak tanpa memilih nama dalam jadual yang sudah dikunci. */
export default function PapanIsi({ data, mingguKe, onMinggu, hariIni, dikunci, onIsi, onUndur, bolehUndur, onButiran, onSimpan, menyimpan, tabMinggu, lintang: modLintang, portal, hanya, tidakDapat, children }) {
  const { C } = useTheme()
  const { notis } = useUi()
  const { aktif: lintang, perluPusing, keluar } = modLintang
  const skrinLebar = useSkrinLebar(), lebar = skrinLebar || lintang, tim = timData(data), minggu = mingguPaparan(data)
  const [peranan, setPeranan] = useState(hanya || "imam")
  const halang = pemeriksa(dikunci ? [] : tidakDapat)
  const [kuas, setKuas] = useState(null) // { p, nama } — nama yang sedang "disalin"
  const kolum = lebar ? PERANAN : PERANAN.filter(([p]) => p === peranan)
  const kolumNama = hanya ? PERANAN.filter(([p]) => p === hanya) : kolum, bersama = hanya && !lebar

  useKembaliSistem(lintang, keluar)
  // Nama berada di bawah skrin: notis dinaikkan supaya tidak menutup nama yang perlu ditekan
  const refBar = useRef(null), naikNotis = lintang || (!lebar && !dikunci)
  useEffect(() => {
    const akar = document.documentElement
    if (!naikNotis || !refBar.current) return undefined
    akar.style.setProperty("--ruang-notis", `${Math.round(window.innerHeight - refBar.current.getBoundingClientRect().top)}px`)
    return () => akar.style.removeProperty("--ruang-notis")
  }, [naikNotis, lintang, perluPusing])
  // Mod melintang bermula pada baris papan yang mengandungi minggu yang sedang dibuka
  const refBaris = useRef(null)
  const terbuka = lintang && !perluPusing
  useEffect(() => { if (terbuka) refBaris.current?.scrollIntoView({ block: "start" }) }, [terbuka])
  const tarikhMula = minggu[mingguKe]?.slots[0]?.tarikh
  async function simpanLintang() {
    if ((await onSimpan()) === false) keluar() // sepanduk ralat berada pada skrin biasa
  }

  function tukarPeranan(p) {
    if (p === peranan) return
    setPeranan(p)
    // Orang yang ada dalam kedua-dua giliran dibawa bersama; nama lain dilepaskan
    setKuas(k => (k && (!k.nama || giliran(tim, p).includes(k.nama)) ? { p, nama: k.nama } : null))
  }

  function tekan(slots, p) {
    if (hanya && p && p !== hanya) return notis(`Bahagian ${p} diisi oleh ${labelPeranan[p]} ${tim[`${p}1`]}.`)
    if (!kuas) {
      if (slots.length === 1 && dikunci) return onButiran(slots[0].id)
      if (slots.length === 1 && slots[0][p]) return setKuas({ p, nama: slots[0][p] })
      return notis("Pilih nama dahulu, kemudian tekan kotak.")
    }
    if (kuas.p !== p) return notis(kuas.nama ? `${kuas.nama} dipilih untuk ${labelPeranan[kuas.p].toLowerCase()}. Tekan kotak dalam lajur ${labelPeranan[kuas.p]}.` : `Tekan kotak dalam lajur ${labelPeranan[kuas.p]}.`)
    const tidakHadir = !kuas.nama, terhalang = slots.filter(s => halang(s, kuas.nama) && s[p] !== kuas.nama)
    const boleh = portal ? slots.filter(s => !terhalang.includes(s)) : slots
    if (!boleh.length) return notis(`${kuas.nama} tidak dapat bertugas pada waktu ini.`)
    const belum = boleh.filter(s => (tidakHadir ? !diganti(s, p) : s[p] !== kuas.nama))
    // Semua sudah bertanda dengan pilihan ini: tekan lagi = batal
    const isi = belum.length ? belum.map(s => ({ id: s.id, nama: tidakHadir ? gantiAuto(s, p, tim) : kuas.nama }))
      : boleh.filter(s => !dikunci || diganti(s, p)).map(s => ({ id: s.id, nama: dikunci ? s[`${p}Asal`] : "" }))
    if (tidakHadir && belum.length && isi.some(x => !x.nama)) return notis("Pilih nama penggantinya di bawah, kemudian tekan kotak.")
    if (isi.length) onIsi(isi, p)
    if (terhalang.length && belum.length) notis(portal ? `${kuas.nama} tidak dapat bertugas pada ${terhalang.map(s => s.waktu).join(", ")}. Waktu lain sudah diisi.` : `${kuas.nama} menanda tidak dapat bertugas pada ${terhalang.map(s => s.waktu).join(", ")}. Semak dengannya dahulu.`)
  }

  const petunjuk = !kuas ? (dikunci ? "Tekan “Tidak hadir” atau nama pengganti, kemudian tekan kotak." : "Pilih nama, kemudian tekan kotak.")
    : !kuas.nama ? `Tekan kotak ${labelPeranan[kuas.p].toLowerCase()} yang tidak hadir. Tekan lagi untuk batal.`
    : `${lebar ? `${kuas.nama} (${labelPeranan[kuas.p].toLowerCase()}): tekan` : "Tekan"} kotak atau tarikh. Tekan lagi untuk ${dikunci ? "batal" : "padam"}.`
  const alat = { flex: 1, minWidth: 0, minHeight: 46, padding: "0 4px", borderRadius: 14, border: `1px solid ${C.border}`, background: C.card, color: C.txt, fontSize: 14, fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }
  const terpilih = { border: `1px solid ${C.navyTxt}`, boxShadow: `0 0 0 2px ${C.navyTxt}` }
  const garis = `54px repeat(7, minmax(0, 1fr))`

  // Merancang di telefon: Undur dan Simpan mengambil tempat petunjuk, hanya selepas ada perubahan.
  // Suis Imam|Bilal berada bersama nama yang ditukarnya, supaya ruang di atas milik lima waktu
  const ringkas = !lebar && !dikunci
  const butangUndur = <button type="button" disabled={!bolehUndur} onClick={onUndur} style={{ ...alat, opacity: bolehUndur ? 1 : 0.5 }}><Undo2 size={17} aria-hidden="true" />Undur</button>
  const butangSimpan = onSimpan && <button type="button" disabled={menyimpan} onClick={onSimpan} style={{ ...alat, flex: 1.15, border: "none", background: C.navy, color: "white", opacity: menyimpan ? 0.6 : 1 }}>{menyimpan ? "Menyimpan…" : "Simpan"}</button>

  const suis = !lebar && !hanya && <TabBaris padat label="Tugas" aktif={peranan} onTukar={tukarPeranan} tab={PERANAN.map(([kunci, label]) => ({ kunci, label, ikon: <IkonPegawai jenis={kunci} cerah={kunci === peranan ? C.navy : undefined} saiz={22} /> }))} style={{ margin: 0, flex: "0 0 124px" }} />

  const barisAlat = (
    <div style={{ display: "flex", gap: 7, ...(lebar ? { flex: "0 1 640px" } : { marginTop: 7 }) }}>
      {!lebar && lain(peranan, labelPeranan[peranan])}
      {dikunci && kolum.map(([p, l]) => {
        const pilih = kuas?.p === p && !kuas.nama
        return <button key={p} type="button" aria-pressed={pilih} onClick={() => setKuas(pilih ? null : { p, nama: "" })} style={{ ...alat, ...(pilih && terpilih) }}>{lebar && <UserX size={17} aria-hidden="true" />}{lebar ? `${l} tidak hadir` : "Tidak hadir"}</button>
      })}
      {butangUndur}
      {butangSimpan}
    </div>
  )

  if (lintang) return (
    <div data-tiada-leret role="region" aria-label="Isi papan melintang" style={{ position: "fixed", inset: 0, zIndex: 150, background: C.bg, color: C.txt, display: "flex", flexDirection: "column", padding: "env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)" }}>
      {perluPusing ? (
        <div role="status" style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, padding: 28, textAlign: "center" }}>
          <span aria-hidden="true" style={{ display: "flex", alignItems: "center", gap: 14, color: C.navyTxt }}><Smartphone size={52} /><RotateCw size={30} /><Smartphone size={52} style={{ transform: "rotate(90deg)" }} /></span>
          <strong style={{ fontSize: 22, lineHeight: 1.3 }}>Pusingkan telefon anda</strong>
          <span style={{ fontSize: 16, lineHeight: 1.5, color: C.txtMuted }}>Jika skrin tidak ikut berpusing, hidupkan putaran automatik dalam tetapan telefon.</span>
          <button type="button" onClick={keluar} style={{ ...alat, flex: "none", minWidth: 150, minHeight: 52, fontSize: 16 }}>Kembali</button>
        </div>
      ) : <>
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", scrollSnapType: "y mandatory" }}>
          {minggu.map(papanMinggu)}
        </div>
        <div ref={refBar} role="group" aria-label="Nama untuk diisi" style={{ flexShrink: 0, display: "flex", alignItems: "stretch", gap: 4, padding: "5px 6px", background: C.card, borderTop: `1px solid ${C.border}` }}>
          <p role="status" className="sr-only">{petunjuk}</p>
          {kolumNama.map(([p, l]) => (
            <div key={p} role="group" aria-label={l} style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "stretch", gap: 4 }}>
              <span aria-hidden="true" style={{ alignSelf: "center", fontSize: 13, fontWeight: "700", letterSpacing: "-0.03em" }}>{l}</span>
              {barisNama(p)}
              {!portal && lain(p, l)}
            </div>
          ))}
          {alatIkon("Undur", Undo2, onUndur, !bolehUndur)}
          {!portal && alatIkon("Simpan", Save, simpanLintang, !onSimpan || menyimpan)}
          {alatIkon(portal ? "Tutup" : "Siap", portal ? X : Check, keluar, false)}
        </div>
      </>}
    </div>
  )

  return (
    <>
      {lebar ? (
        <div className="papan-lebar" style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "clip" }}>
          <div style={{ padding: "4px 20px 10px" }}>{children}{notaTidakDapat(minggu)}</div>
          {minggu.map(papanMinggu)}
        </div>
      ) : (
        <GelungMinggu ke={mingguKe} onKe={onMinggu} jumlah={minggu.length} kaki={<div style={{ padding: "3px 20px" }}>{children}{notaTidakDapat(minggu.slice(mingguKe, mingguKe + 1))}</div>} kepala={<>
          {tabMinggu}
          {hanya && <p style={{ margin: "0 22px 8px", fontSize: 14, lineHeight: 1.35, color: C.txtMuted }}>Nama kecil di bawah ialah {hanya === "imam" ? "bilal" : "imam"} waktu itu.</p>}
        </>}>
          {minggu.map(papanMinggu)}
        </GelungMinggu>
      )}

      <div ref={refBar} role="group" aria-label="Nama untuk diisi" style={{ flexShrink: 0, padding: ringkas ? (portal ? "6px 12px calc(12px + env(safe-area-inset-bottom))" : "6px 12px 8px") : "8px 12px 10px", background: C.card, color: C.txt, borderTop: `1px solid ${C.border}`, boxShadow: C.shadowMd }}>
        <div style={{ display: "flex", alignItems: "center", gap: ringkas ? 7 : 12, marginBottom: ringkas ? 6 : 7, minHeight: ringkas ? 50 : undefined }}>
          {suis}
          {ringkas && !portal && alatIkon("Pusing", RotateCw, modLintang.masuk, false, "Isi melintang")}
          <p role="status" className={ringkas && (onSimpan || bolehUndur) ? "sr-only" : undefined} style={ringkas && (onSimpan || bolehUndur) ? undefined : { flex: 1, margin: "0 2px", fontSize: 14, lineHeight: 1.3, color: C.txtMuted }}>{petunjuk}</p>
          {lebar && barisAlat}
          {ringkas && (bolehUndur || onSimpan) && (hanya ? butangUndur : alatIkon("Undur", Undo2, onUndur, !bolehUndur))}
          {ringkas && butangSimpan}
        </div>
        <div style={{ display: "flex", gap: 18 }}>
          {kolumNama.map(([p, l]) => {
            return (
              <div key={p} role="group" aria-label={l} style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 8 }}>
                {lebar && <span style={{ fontSize: 15, fontWeight: "700" }}>{l}</span>}
                <div style={{ flex: 1, minWidth: 0, display: "grid", gridTemplateColumns: `repeat(auto-fit, minmax(${ringkas ? 56 : 62}px, 1fr))`, gap: 7 }}>
                  {barisNama(p)}
                  {ringkas && !portal && lain(p, l)}
                </div>
                {lebar && !portal && lain(p, l)}
              </div>
            )
          })}
        </div>
        {!lebar && !ringkas && barisAlat}
      </div>
    </>
  )

  function barisNama(p) {
    const k = Object.fromEntries(kuota(data, p).map(x => [x.nama, x.waktu])), senarai = namaPapan(data, p, dikunci)
    const baharu = kuas?.p === p && kuas.nama && !senarai.includes(kuas.nama) ? [kuas.nama] : []
    return [...senarai, ...baharu].map(n => {
      const pilih = kuas?.p === p && kuas.nama === n
      return (
        <button key={n} type="button" aria-pressed={pilih} onClick={() => setKuas(pilih ? null : { p, nama: n })} style={{ flex: 1, minWidth: 0, minHeight: 50, padding: lintang ? "4px 0" : "4px 2px", ...gayaMagnet(warnaMagnet(n, p, tim)), fontSize: lintang ? "clamp(13px, 1.7vw, 14px)" : 15, lineHeight: 1.2, fontWeight: "700", letterSpacing: lintang ? "-0.04em" : "-0.02em", cursor: "pointer", overflowWrap: "anywhere", ...(pilih && { boxShadow: `0 0 0 2px ${C.card}, 0 0 0 4.5px ${C.navyTxt}` }) }}>
          {n}<span style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 4, fontSize: 13, fontWeight: "600" }}><IkonPegawai nama={n} peranan={p} tim={tim} saiz={20} />{!dikunci && (k[n] || 0)}</span>
        </button>
      )
    })
  }

  /** Ikon di atas label kecil; `nama` = nama penuh untuk pembaca skrin. */
  function alatIkon(teks, Ikon, klik, mati, nama) {
    const utama = teks === "Simpan" && !mati
    return <button type="button" aria-label={nama} disabled={mati} onClick={klik} style={{ ...alat, flex: "0 0 48px", padding: 0, flexDirection: "column", gap: 1, fontSize: 13, letterSpacing: "-0.03em", ...(utama && { background: C.navy, color: "white", border: "none" }), opacity: mati ? 0.5 : 1 }}><Ikon size={18} aria-hidden="true" />{teks}</button>
  }

  /** Siapa tidak dapat bertugas dalam minggu yang dilihat (skrin lebar: sebulan). */
  function notaTidakDapat(m) {
    const baris = dikunci ? [] : ayatOrang(tidakDapat, new Set(m.flatMap(x => x.slots.map(s => s.tarikh))))
    return baris.length > 0 && <p style={{ margin: "6px 0 0", fontSize: 14, lineHeight: 1.4, color: C.txt }}><Ban size={15} color={C.danger} aria-hidden="true" style={{ verticalAlign: "-2.5px", marginRight: 5 }} /><strong>Tidak dapat</strong> · {baris.join("; ")}</p>
  }

  function lain(p, l) {
    return <Lungsur bebas label={`${l}, nama lain`} tajuk={l} nilai="" onUbah={nama => setKuas({ p, nama })} kosong="Lain" pilihan={semuaPegawai(tim).filter(n => !namaPapan(data, p, dikunci).includes(n))}
      style={{ ...alat, flex: lintang ? "0 0 44px" : lebar ? "0 0 86px" : 1, minHeight: ringkas ? 50 : 46, padding: lintang ? "7px 0 3px" : "0 10px", ...(lintang && { width: 44, gap: 0, fontSize: 13, letterSpacing: "-0.03em", flexDirection: "column" }) }} />
  }

  function papanMinggu(m, i) {
    const hari = HARI.map((_, h) => m.slots.filter(s => new Date(`${s.tarikh}T00:00:00`).getDay() === h))
    // Petak tanpa tarikh bulan ini: diisi warna pudar supaya papan kelihatan penuh, bukan rosak
    const luar = { borderRadius: 8, margin: 1.5, background: `${C.border}80` }
    return (
      <section key={m.ke} inert={!lebar && i !== mingguKe} ref={lintang && m.slots.some(s => s.tarikh === tarikhMula) ? refBaris : undefined} aria-label={m.label} style={{ display: "grid", gridTemplateColumns: garis, color: C.txt, ...(lintang ? { padding: "2px 4px 3px", height: "100%", minHeight: 260, boxSizing: "border-box", scrollSnapAlign: "start", scrollSnapStop: "always", gridTemplateRows: "44px repeat(5, minmax(40px, 1fr))" } : lebar ? { padding: "4px 14px 14px" } : { padding: "2px 3px 0", height: "var(--tinggi-minggu)", boxSizing: "border-box", scrollSnapAlign: "start", scrollSnapStop: "always", gridTemplateRows: "44px repeat(5, minmax(44px, 1fr))" }) }}>
        {lebar ? <h2 aria-label={m.label} style={{ alignSelf: "center", textAlign: "center", fontSize: 17, fontWeight: "800" }}>M{m.ke}</h2> : <span />}
        {hari.map((slots, h) => {
          const s = slots[0], kini = s?.tarikh === hariIni
          return s ? (
            <button key={h} type="button" onClick={() => tekan(slots, lebar ? kuas?.p : peranan)} aria-label={`Isi sehari: ${s.hari}, ${tarikhPenuh(s.tarikh)}${kini ? " (hari ini)" : ""}`} style={{ minWidth: 0, minHeight: lebar && !lintang ? 50 : 44, padding: 1.5, border: "none", background: "none", color: "inherit", cursor: "pointer" }}>
              <span style={{ height: "100%", ...gayaLabel(kini ? "kini" : "tarikh", "100%"), display: "flex", flexDirection: lebar ? "row" : "column", alignItems: "center", justifyContent: "center", gap: lebar ? 6 : 0, lineHeight: 1.15 }}>
                <span style={{ fontSize: 13, fontWeight: "600" }}>{lebar ? s.hari : SINGKAT[h]}</span><span style={{ fontSize: 17, fontWeight: "800" }}>{+s.tarikh.slice(8)}</span>
              </span>
            </button>
          ) : <span key={h} aria-hidden="true" className="petak-luar" style={{ ...luar, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: "600", color: C.txtMuted }}>{lebar ? HARI[h] : SINGKAT[h]}</span>
        })}
        {NAMA_WAKTU.map(w => [
          <span key={w} style={{ ...gayaLabel("waktu", 30), alignSelf: "center", margin: "0 2px 0 1px", fontSize: 13, letterSpacing: "-0.06em", whiteSpace: "nowrap" }}>{w}</span>,
          ...hari.map((slots, h) => {
            const s = slots.find(x => x.waktu === w)
            if (!s) return <span key={w + h} aria-hidden="true" className="petak-luar" style={{ ...luar, marginInline: lebar ? 2.5 : 1.5 }} />
            return (
              <span key={w + h} style={{ minWidth: 0, display: "flex", paddingInline: lintang ? 1 : lebar ? 3 : 0 }}>
                {kolum.map(([p, l]) => {
                  const nama = s[p] || ""
                  const ganti = diganti(s, p), sama = !dikunci && nama && s.imam === s.bilal
                  const rakan = bersama ? s[p === "imam" ? "bilal" : "imam"] || "" : "", kunciRakan = hanya && p !== hanya
                  // Orang yang sedang diisi sudah bertugas dalam peranan yang satu lagi pada waktu ini
                  // Nama yang dipilih tidak dapat bertugas di sini; atau orang di kotak ini menanda tidak dapat selepas namanya diletakkan
                  const tutup = kuas?.p === p && !!kuas.nama && nama !== kuas.nama && halang(s, kuas.nama), salah = !!nama && halang(s, nama)
                  const awas = !!kuas?.nama && (rakan || (kunciRakan ? nama : "")) === kuas.nama
                  return (
                    <button key={p} type="button" className="kotak-papan" onClick={() => tekan([s], p)}
                      aria-label={`${s.hari}, ${tarikhPenuh(s.tarikh)}, ${w}, ${l.toLowerCase()}: ${nama || "belum diisi"}${ganti ? `, ganti ${s[`${p}Asal`]}` : ""}${sama ? ", nama imam dan bilal sama" : ""}${salah ? `, ${nama} tidak dapat bertugas` : ""}${tutup ? `, ${kuas.nama} tidak dapat bertugas` : ""}${rakan ? `, ${p === "imam" ? "bilal" : "imam"} ${rakan}` : ""}`}
                      style={{ flex: 1, minWidth: 0, padding: lebar ? 1.5 : "1.5px 0.75px", border: "none", background: "none", cursor: "pointer", ...(bersama && { display: "flex", flexDirection: "column" }) }}>
                      <span style={{ ...(bersama ? { flex: 1, minHeight: 0, width: "100%", boxSizing: "border-box" } : { height: "100%" }), borderRadius: 8, ...(kunciRakan ? { color: C.txtMuted, border: awas || sama ? `2px solid ${C.danger}` : `1px solid ${C.border}` } : nama ? { ...gayaMagnet(warnaMagnet(nama, p, tim), ganti), ...((sama || salah) && { border: `3px solid ${C.danger}` }), ...(tutup && { opacity: 0.45 }) } : tutup ? { color: C.danger, background: C.dangerLt, border: `1px solid ${C.danger}` } : { color: C.txt, border: `1px dashed ${C.medanTepi}` }),
                        display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", whiteSpace: nama.length > 7 && !lebar ? "normal" : "nowrap", overflowWrap: "anywhere", textAlign: "center", lineHeight: 1.1, fontSize: nama.length > 7 && !lebar ? 11.5 : lintang ? "clamp(11.5px, 1.65vw, 14px)" : nama.length > 6 ? "clamp(11.5px, 3.05vw, 14px)" : "clamp(11.5px, 3.4vw, 14px)", fontWeight: "700", letterSpacing: nama.length > 6 && !lebar ? "-0.06em" : "-0.05em", ...(!bersama && { flexDirection: "column", gap: 1 }) }}>{!bersama && <IkonPegawai className="ikon-kotak" nama={nama} peranan={p} tim={tim} saiz={20} />}{!nama && tutup ? <Ban size={20} aria-hidden="true" /> : nama}</span>
                      {bersama && <span aria-hidden="true" style={{ width: "100%", height: 15, borderRadius: 5, overflow: "hidden", whiteSpace: "nowrap", textAlign: "center", fontSize: 11.5, lineHeight: "15px", letterSpacing: "-0.04em", fontWeight: awas || sama ? "800" : "500", color: awas || sama ? C.danger : C.txtMuted }}>{rakan}</span>}
                    </button>
                  )
                })}
              </span>
            )
          }),
        ])}
      </section>
    )
  }
}
