import { useEffect, useState } from "react"
import { KeyRound } from "lucide-react"
import { supabase } from "../supabase.js"
import { semakKata } from "../semakKata.js"
import { useUi } from "../context/UiContext.jsx"
import Butang from "./ui/Butang.jsx"
import Helaian from "./ui/Helaian.jsx"
import MedanKata from "./ui/MedanKata.jsx"

const MIN = 8
const RALAT = {
  same_password: "Kata laluan baharu mesti berbeza daripada yang sekarang.",
  weak_password: "Kata laluan ini terlalu mudah. Guna yang lebih panjang, dengan huruf dan nombor.",
}

/** Tukar kata laluan akaun yang sedang log masuk, kemudian log keluar semua peranti lain. */
export default function TukarKataLaluan({ onTutup }) {
  const { notis } = useUi()
  const [kini, setKini] = useState(""), [baharu, setBaharu] = useState(""), [ulang, setUlang] = useState("")
  const [ralat, setRalat] = useState({}), [sibuk, setSibuk] = useState(false)
  const [emel, setEmel] = useState("") // supaya pengurus kata laluan telefon mengemas kini akaun yang betul
  useEffect(() => { supabase.auth.getSession().then(({ data }) => setEmel(data.session?.user?.email || "")) }, [])

  async function simpan(e) {
    e.preventDefault()
    if (sibuk) return
    const salah = !kini ? { kini: "Masukkan kata laluan sekarang." }
      : baharu.length < MIN ? { baharu: `Sekurang-kurangnya ${MIN} aksara.` }
      : baharu === kini ? { baharu: RALAT.same_password }
      : ulang !== baharu ? { ulang: "Tidak sama dengan kata laluan baharu." } : null
    if (salah) return setRalat(salah)
    setRalat({}); setSibuk(true)
    try {
      const sebab = await semakKata(kini)
      if (sebab) return setRalat({ kini: sebab })
      const { error } = await supabase.auth.updateUser({ password: baharu, current_password: kini })
      if (error) return setRalat({ baharu: RALAT[error.code] || "Kata laluan tidak dapat ditukar. Semak sambungan internet, kemudian cuba lagi." })
      const { error: e2 } = await supabase.auth.signOut({ scope: "others" })
      notis(e2 ? "Kata laluan ditukar, tetapi peranti lain mungkin masih log masuk. Tukar sekali lagi untuk mengeluarkannya." : "Kata laluan ditukar. Peranti lain dilog keluar.", e2 ? undefined : "ok")
      onTutup()
    } catch { setRalat({ baharu: "Kata laluan tidak dapat ditukar. Semak sambungan internet, kemudian cuba lagi." }) }
    finally { setSibuk(false) }
  }
  const medan = (set, kunci) => ({ ralat: ralat[kunci], onChange: e => { set(e.target.value); setRalat({}) } })

  return (
    <Helaian tajuk="Tukar kata laluan" sub="Semua peranti lain akan dilog keluar." onTutup={() => !sibuk && onTutup()}>
      <form onSubmit={simpan}>
        <input type="text" name="username" autoComplete="username" value={emel} readOnly hidden />
        <MedanKata label="Kata laluan sekarang" value={kini} {...medan(setKini, "kini")} />
        <MedanKata label="Kata laluan baharu" autoComplete="new-password" petunjuk={`Sekurang-kurangnya ${MIN} aksara.`} value={baharu} {...medan(setBaharu, "baharu")} />
        <MedanKata label="Ulang kata laluan baharu" autoComplete="new-password" value={ulang} {...medan(setUlang, "ulang")} />
        <Butang type="submit" ikon={KeyRound} disabled={sibuk}>{sibuk ? "Menukar…" : "Tukar kata laluan"}</Butang>
      </form>
    </Helaian>
  )
}
