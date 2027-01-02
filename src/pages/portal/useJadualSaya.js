import { useCallback, useEffect, useMemo, useState } from "react"
import { supabase } from "../../supabase.js"
import { lihatSahaja } from "../../pasang.js"
import { BULAN_MULA_RANCANGAN } from "../../biro/timPegawai.js"
import { tambahHari } from "../../biro/tarikh.js"
import { sekarangMalaysia } from "../../biro/waktuSolat.js"

/** Jadual yang sudah dikunci untuk pautan peribadi: bulan semasa dan seterusnya dimuat terus, bulan lama apabila dipilih.
 *  Dimuat semula apabila aplikasi dibuka kembali, supaya penggantian terbaru kelihatan. */
export function useJadualSaya(token, pin) {
  const [senarai, setSenarai] = useState(null)
  const [isi, setIsi] = useState({})   // id bulan → { bulan, label, data }
  const [program, setProgram] = useState([]) // program yang dikendalikan imam dan bilal Maghrib
  const [id, setId] = useState(null)
  const [ralat, setRalat] = useState("")
  const [kini, setKini] = useState(() => sekarangMalaysia())

  const panggil = useCallback(async p_bulan_id => {
    const { data, error } = await supabase.rpc("portal_pegawai", { p_token: token, p_pin: pin || null, ...(p_bulan_id ? { p_bulan_id } : {}) })
    if (error || !data) throw error || new Error("kosong")
    return data
  }, [token, pin])

  const muat = useCallback(async () => {
    const sekarang = sekarangMalaysia(), bulanIni = sekarang.iso.slice(0, 7)
    try {
      const semua = (await panggil()).filter(b => b.bulan >= BULAN_MULA_RANCANGAN).sort((a, b) => a.bulan.localeCompare(b.bulan))
      const perlu = semua.filter(b => b.bulan >= bulanIni)
      const semalam = semua.filter(b => b.bulan < bulanIni && b.bulan === tambahHari(sekarang.iso, -1).slice(0, 7)) // 1 hari bulan: waktu semalam masih boleh ditanda
      const baharu = await Promise.all([...semalam, ...perlu].map(b => panggil(b.id)))
      const lalai = (perlu[0] || semua[semua.length - 1])?.id || null
      setKini(sekarang); setSenarai(semua); setRalat("")
      setIsi(Object.fromEntries(baharu.map(b => [b.id, b])))
      setId(lama => (semua.some(b => b.id === lama) ? lama : lalai))
    } catch { setRalat("Jadual tidak dapat dimuat. Semak sambungan internet, kemudian cuba lagi.") }
  }, [panggil])

  useEffect(() => {
    const t = setTimeout(muat, 0), kembali = () => { if (document.visibilityState === "visible") muat() }
    document.addEventListener("visibilitychange", kembali)
    return () => { clearTimeout(t); document.removeEventListener("visibilitychange", kembali) }
  }, [muat])

  // Dimuat semula bersama jadual, supaya nama dalam Kuliah mengikut penggantian terbaru. Tiada apa-apa dipaparkan jika SQL 00000034 belum dijalankan.
  useEffect(() => {
    if (!senarai) return undefined
    let batal = false
    supabase.rpc("portal_program", { p_token: token, p_pin: pin || null }).then(({ data }) => { if (!batal && Array.isArray(data)) setProgram(data) }, () => {})
    return () => { batal = true }
  }, [senarai, isi, token, pin])
  const isiPenuh = useMemo(() => Object.fromEntries(Object.entries(isi).map(([k, b]) => [k, { ...b, data: { ...b.data, program } }])), [isi, program])

  // Bulan lama: dimuat apabila dipilih
  const perluIsi = id && !isi[id]
  useEffect(() => {
    if (!perluIsi) return undefined
    let batal = false
    panggil(id).then(b => { if (!batal) { setRalat(""); setIsi(x => ({ ...x, [b.id]: b })) } }, () => { if (!batal) setRalat("Bulan ini tidak dapat dimuat. Cuba lagi.") })
    return () => { batal = true }
  }, [perluIsi, id, panggil])

  /** Tanda atau batalkan "Saya ganti", atau rekod jemaah yang mengisi tempat itu (`jemaah` = namanya, boleh ""); pulangkan "ok" atau sebabnya. Jadual terkini dari pelayan terus dipaparkan. */
  const tanda = useCallback(async ({ bulan, slot, peranan, batal = false, jemaah }) => {
    if (lihatSahaja) return "lihat"
    try {
      const { data, error } = await supabase.rpc(jemaah === undefined ? "portal_ganti" : "portal_ganti_jemaah", { p_token: token, p_pin: pin || null, p_bulan_id: bulan, p_slot_id: slot, p_peranan: peranan, ...(jemaah === undefined ? { p_batal: batal } : { p_nama: jemaah }) })
      if (error?.code === "PGRST202") return "belum_sedia"
      if (error) return "gagal"
      if (!data) { muat(); return "tidak_boleh" }
      setIsi(x => ({ ...x, [data.bulan.id]: data.bulan }))
      return data.status
    } catch { return "gagal" }
  }, [token, pin, muat])

  /** Jawapan "Dimaklumkan awal?" bagi waktu yang diganti sendiri; pulangkan "ok" atau sebabnya. */
  const urus = useCallback(async ({ bulan, slot, peranan, cara }) => {
    if (lihatSahaja) return "lihat"
    try {
      const { data, error } = await supabase.rpc("portal_urus_ganti", { p_token: token, p_pin: pin || null, p_bulan_id: bulan, p_slot_id: slot, p_peranan: peranan, p_cara: cara })
      if (error?.code === "PGRST202") return "belum_sedia"
      if (error) return "gagal"
      if (!data) { muat(); return "tidak_boleh" }
      setIsi(x => ({ ...x, [data.bulan.id]: data.bulan }))
      return data.status
    } catch { return "gagal" }
  }, [token, pin, muat])

  /** Tukar tugas ({ peranan, a, b, slotA, slotB }) atau batalkannya ({ batal: id }); pulangkan "ok" atau sebabnya. */
  const tukarTugas = useCallback(async (bulan, { batal, peranan, b, slotA, slotB }) => {
    if (lihatSahaja) return "lihat"
    try {
      const { data, error } = await supabase.rpc("portal_tukar", { p_token: token, p_pin: pin || null, p_bulan_id: bulan, ...(batal ? { p_batal: batal } : { p_peranan: peranan, p_dengan: b, p_beri: slotA, p_ambil: slotB }) })
      if (error?.code === "PGRST202") return "belum_sedia"
      if (error) return "gagal"
      if (!data) { muat(); return "berubah" }
      setIsi(x => ({ ...x, [data.bulan.id]: data.bulan }))
      return data.status
    } catch { return "gagal" }
  }, [token, pin, muat])

  return { senarai, isi: isiPenuh, program, id, setId, bulan: isiPenuh[id] || null, ralat, cuba: muat, kini, tanda, urus, tukarTugas }
}
