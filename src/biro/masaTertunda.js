/** Tetapan masa yang sudah ditaip tetapi belum disahkan tersimpan: { masa_waktu?, masa_program? }.
 *  Dikongsi antara skrin, supaya skrin yang dibuka sejurus selepas menaip tidak membaca nilai lama atau separuh siap daripada pangkalan data. */
const tertunda = {}

export const tandaTertunda = (lajur, nilai) => { tertunda[lajur] = nilai }
/** Buang tanda selepas berjaya disimpan, melainkan nilainya sudah berubah lagi. */
export const siapTertunda = (lajur, nilai) => { if (tertunda[lajur] === nilai) delete tertunda[lajur] }
export const denganTertunda = data => ({ ...data, ...tertunda })
