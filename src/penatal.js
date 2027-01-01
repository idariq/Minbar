/** Bekas tatalan sebuah halaman (`data-penatal`); tanpa bekas, halaman itu sendiri. */
export const penatalHalaman = () => document.querySelector("[data-penatal]") || document.scrollingElement
export const keAtasHalaman = () => penatalHalaman().scrollTo(0, 0)
