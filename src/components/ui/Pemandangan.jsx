import { useTheme } from "../../context/ThemeContext.jsx"
import { LANGIT, lapisKertas } from "../../constants/langit.js"
import { Awan, Bintang, FotoMasjid, Suria, TepiKertas } from "./Langit.jsx"

const TINGGI = 240

/** Lapisan lukisan selebar 390px yang melekat pada satu sisi, supaya susunannya kekal pada semua lebar skrin. */
const Lapisan = ({ sisi, children }) => <svg width="390" height={TINGGI} viewBox={`0 0 390 ${TINGGI}`} style={{ position: "absolute", top: 0, [sisi]: 0 }}>{children}</svg>

/** Kepala tinggi bergaya kertas (Hari ini, log masuk, portal): langit ikut waktu semasa dan masjid. `children` di atas langit (teks putih). */
export default function Pemandangan({ children, suriaY = 93 }) {
  const { C, resolvedTheme, langit } = useTheme()
  const gelap = resolvedTheme === "dark", { latar, awan, malam, bulan } = LANGIT[langit]
  return (
    <header data-langit={langit} style={{ position: "relative", height: TINGGI, flexShrink: 0, overflow: "hidden", color: "white", background: latar }}>
      {/* Mod gelap pada waktu siang: langit diredupkan supaya tidak menyilau */}
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: latar, filter: gelap && !malam ? "brightness(0.7)" : undefined }}>
        <Lapisan sisi="left"><Awan x={14} y={158} z={0.62} warna={awan[0]} /><Awan x={104} y={204} z={0.7} warna={awan[1]} /></Lapisan>
        <Lapisan sisi="right">
          <Awan x={378} y={128} z={0.6} warna={awan[0]} />
          <Suria waktu={langit} x={262} y={suriaY} />
          {bulan && <><Bintang x={222} y={74} r={4} /><Bintang x={366} y={84} r={3.4} /></>}
        </Lapisan>
        <FotoMasjid malam={malam} lebar={242} style={{ right: -14, top: 90 }} />
      </div>
      <TepiKertas tinggi={26} jejari={28} lapis={lapisKertas(langit, gelap)} warna={C.bg} />
      {children}
    </header>
  )
}
