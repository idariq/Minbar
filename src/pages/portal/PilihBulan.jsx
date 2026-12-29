import { useState } from "react"
import { Check } from "lucide-react"
import { useTheme } from "../../context/ThemeContext.jsx"
import BarisBulan from "../../components/BarisBulan.jsx"
import { BarisPilih } from "../../components/ui/Borang.jsx"
import Helaian from "../../components/ui/Helaian.jsx"

/** Tukar bulan dalam pautan: baris ‹ bulan › yang sama dengan aplikasi; tekan nama bulan untuk senarai penuh. */
export default function PilihBulan({ senarai, nilai, onUbah }) {
  const { C } = useTheme()
  const [buka, setBuka] = useState(false)
  const urut = [...senarai].sort((a, b) => a.bulan.localeCompare(b.bulan)), kini = urut.findIndex(b => b.id === nilai)
  return <>
    <BarisBulan label={urut[kini]?.label || "Pilih bulan"} sebelah={arah => (kini < 0 ? undefined : urut[kini + arah])} onTukar={b => onUbah(b.id)} onSenarai={() => setBuka(true)} style={{ margin: "0 auto" }} />
    {buka && (
      <Helaian tajuk="Pilih bulan" onTutup={() => setBuka(false)}>
        <div>
          {[...urut].reverse().map(b => <BarisPilih key={b.id} tajuk={b.label} aria-current={b.id === nilai || undefined} kanan={b.id === nilai ? <Check size={20} color={C.navyTxt} aria-hidden="true" /> : undefined}
            onClick={() => { setBuka(false); if (b.id !== nilai) onUbah(b.id) }} />)}
        </div>
      </Helaian>
    )}
  </>
}
