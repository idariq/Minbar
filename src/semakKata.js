import { supabase } from "./supabase.js"

/** Semak kata laluan pengguna yang sedang log masuk. Pulangkan "" jika betul, atau ayat ralat. Emel diambil daripada sesi semasa (bukan pemalar dalam kod). */
export async function semakKata(kata) {
  const { data: { session } } = await supabase.auth.getSession()
  const { error } = await supabase.auth.signInWithPassword({ email: session?.user?.email || "", password: kata })
  if (!error) return ""
  return error.status >= 400 && error.status < 429 ? "Kata laluan salah." : "Kata laluan tidak dapat disemak. Semak sambungan internet, kemudian cuba lagi."
}
