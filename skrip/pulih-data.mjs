/* global process */
// Tukar fail "Salinan data Minbar" kepada SQL untuk projek Supabase yang BAHARU dan kosong (semua migrasi sudah dijalankan).
//   node skrip/pulih-data.mjs <salinan.json> <folder-keluar> [https://projek-baharu.supabase.co]
// Hasil: <folder>/pulih.sql (jalankan dengan psql atau SQL Editor) dan <folder>/gambar/ (muat naik ke bucket `penceramah`, kekalkan folder dan nama).
// SQL berhenti tanpa mengubah apa-apa jika biro_bulan sudah ada rekod. Pautan portal mendapat token baharu tanpa PIN: hantar semula kepada setiap orang.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, resolve, sep } from "node:path"

// Susunan penting: penceramah sebelum bayarannya; tandaan "tidak dapat" sebelum log, kerana pencetusnya menulis log
const SUSUNAN = ["biro_bulan", "biro_penceramah", "penceramah_bayaran", "biro_senarai", "tetapan", "pegawai_bulan", "pegawai_senarai", "akses_portal", "pegawai_tidak_dapat", "pegawai_log"]

const [, , masuk, keluar, url] = process.argv
if (!masuk || !keluar) { console.error("Guna: node skrip/pulih-data.mjs <salinan.json> <folder-keluar> [url projek baharu]"); process.exit(1) }
let teks = readFileSync(masuk, "utf8")
if (url) teks = teks.replace(/https?:\/\/[^"\\\s/]+(?=\/storage\/v1\/object\/public\/penceramah\/)/g, () => url.replace(/\/+$/, ""))
const { aplikasi, versi, jadual, gambar } = JSON.parse(teks)
if (aplikasi !== "Minbar" || versi !== 1) throw new Error("Ini bukan fail salinan data Minbar yang dikenali.")
const asing = Object.keys(jadual).filter(t => !SUSUNAN.includes(t)), tiada = SUSUNAN.filter(t => !jadual[t])
if (asing.length || tiada.length) throw new Error(`Jadual tidak sepadan. Tidak dikenali: ${asing.join(", ") || "-"}. Tiada dalam fail: ${tiada.join(", ") || "-"}.`)

const petik = s => `'${s.replaceAll("'", "''")}'`
const nama = s => `"${s.replaceAll('"', '""')}"`
const sql = ["begin;", "do $$ begin if exists (select 1 from public.biro_bulan) then raise exception 'Pangkalan data ini sudah ada rekod. Pemulihan dibatalkan.'; end if; end $$;"]
for (const t of SUSUNAN) {
  sql.push(`delete from public.${t};`)
  const lajur = [...new Set(jadual[t].flatMap(Object.keys))].map(nama).join(", ")
  for (let i = 0; i < jadual[t].length; i += 50) sql.push(`insert into public.${t} (${lajur})${t === "pegawai_log" ? " overriding system value" : ""} select ${lajur} from jsonb_populate_recordset(null::public.${t}, ${petik(JSON.stringify(jadual[t].slice(i, i + 50)))}::jsonb);`)
}
sql.push("select setval(pg_get_serial_sequence('public.pegawai_log', 'id'), coalesce((select max(id) from public.pegawai_log), 0) + 1, false);", "commit;")
const folder = resolve(keluar, "gambar")
mkdirSync(folder, { recursive: true })
writeFileSync(resolve(keluar, "pulih.sql"), sql.join("\n") + "\n")
for (const [laluan, data] of Object.entries(gambar)) {
  const f = resolve(folder, laluan)
  if (!f.startsWith(folder + sep)) throw new Error(`Laluan gambar tidak sah: ${laluan}`)
  mkdirSync(dirname(f), { recursive: true })
  writeFileSync(f, Buffer.from(data.slice(data.indexOf(",") + 1), "base64"))
}
console.log(SUSUNAN.map(t => `${t}: ${jadual[t].length}`).join("\n") + `\ngambar: ${Object.keys(gambar).length}`)
