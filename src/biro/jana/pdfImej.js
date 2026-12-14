import { importSelamat } from "../../importSelamat.js"

export async function renderPdfKeImej(arrayBuffer) {
  const pdfjs = await importSelamat(() => import("pdfjs-dist"))
  const workerUrl = (await importSelamat(() => import("pdfjs-dist/build/pdf.worker.min.mjs?url"))).default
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
