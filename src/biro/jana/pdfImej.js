import { importSelamat } from "../../importSelamat.js"

// Binaan "legacy" pdf.js: binaan biasa memerlukan ciri JavaScript yang belum ada dalam banyak pelayar (cth. Map.getOrInsertComputed).
async function renderPdfKeImej(arrayBuffer) {
  const pdfjs = await importSelamat(() => import("pdfjs-dist/legacy/build/pdf.min.mjs"))
  const workerUrl = (await importSelamat(() => import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"))).default
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise
  const imgs = []
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n)
    const viewport = page.getViewport({ scale: 2 })
    const canvas = document.createElement("canvas")
    canvas.width = viewport.width
    canvas.height = viewport.height
    const ctx = canvas.getContext("2d")
    await page.render({ canvasContext: ctx, viewport }).promise
    imgs.push(canvas.toDataURL("image/jpeg", 0.9))
  }
  return imgs
}

/** Dokumen untuk PratontonPdf: { url, namaFail, pages }. Jika halamannya tidak dapat dijadikan imej, dokumen tetap boleh dibuka dan dimuat turun (`ralatPratonton`). */
export async function sediaPratonton(doc, namaFail) {
  const dok = { url: URL.createObjectURL(doc.output("blob")), namaFail }
  try { return { ...dok, pages: await renderPdfKeImej(doc.output("arraybuffer")) } }
  catch (e) { console.error("Pratonton PDF gagal:", e); return { ...dok, pages: null, ralatPratonton: true } }
}
