// Kandungan "Panduan biro" (PDF dalam Tetapan). Nama dalam tanda petik ialah nama butang sebenar: kemas kini di sini jika butangnya bertukar.
// Repo ini awam, jadi jangan tulis nama orang, nombor telefon atau pautan di sini.

/** Ringkasan pada muka pertama: [bila, apa]. */
export const BILA = [
  ["Setiap hari", "Semak Hari ini. Tanda penceramah yang tidak hadir."],
  ["Setiap minggu", "Hantar poster kuliah. Semak perubahan imam dan bilal."],
  ["Mulai 27 hari bulan", "Siapkan jadual bulan depan: kuliah, imam dan bilal."],
  ["Hujung bulan", "Lengkapkan rekod, semak laporan dan muat turun salinan data."],
]

/** [{ tajuk, nota?, langkah?: bernombor, isi?: senarai biasa }]; setiap baris [tajuk, huraian]. */
export const BAHAGIAN = [
  { tajuk: "Hari pertama", langkah: [
    ["Log masuk", "Guna emel dan kata laluan sementara daripada penjaga sistem."],
    ["Tukar kata laluan", "Tetapan, kemudian \"Tukar kata laluan\". Hanya anda patut mengetahuinya."],
    ["Semak nama dan pautan", "Tetapan, kemudian \"Pegawai dan AJK\". Pastikan semua nama betul."],
    ["Semak templat", "Tetapan, kemudian \"Templat mingguan\". Jadual kuliah setiap bulan dibuat daripada templat ini."],
  ] },
  { tajuk: "Setiap hari", isi: [
    ["Penceramah hadir", "Tidak perlu buat apa-apa. Kuliah yang sudah berlangsung ditanda Hadir secara automatik apabila aplikasi dibuka."],
    ["Penceramah tidak hadir", "Tekan kuliah itu, kemudian pilih \"Ganti\", \"Tangguh\" atau \"Batal\". Jika diganti, pilih nama penggantinya."],
    ["Beri saguhati secara dalam talian", "Tekan kuliah itu, kemudian \"Bayar saguhati\". Butang ini muncul jika akaun bank atau QR penceramah sudah disimpan. Bayaran dibuat dalam aplikasi bank, bukan dalam Minbar."],
  ] },
  { tajuk: "Setiap minggu", isi: [
    ["Poster kuliah", "Tekan kuliah itu, kemudian \"Poster\". Kongsi kepada kumpulan masjid."],
    ["Perubahan imam dan bilal", "Jika pegawai mengubah sesuatu, Hari ini memaparkan \"perubahan baharu oleh pegawai\". Tekan untuk melihat siapa mengubah apa."],
  ] },
  { tajuk: "Jadual kuliah bulan depan", nota: "Mulai 27 hari bulan, jadual bulan depan dibuat sendiri apabila Kuliah dibuka.", langkah: [
    ["Buka bulan depan", "Dalam Kuliah, tekan nama bulan, kemudian pilih bulan itu. Jika belum ada, tekan \"Bulan baharu\"."],
    ["Semak setiap kuliah", "Tekan kuliah, kemudian \"Ubah butiran\" jika penceramah atau pengisian berubah."],
    ["Tambah program khas", "Guna \"Tambah program besar\". Jika ia bertindih dengan kuliah biasa, batalkan kuliah itu."],
    ["Hantar kad kepada penceramah", "Tekan \"Kongsi\", kemudian \"Kad penceramah\". Hantar kepada setiap penceramah."],
    ["Cetak dan kongsi jadual", "Tekan \"Kongsi\", kemudian \"Jadual A2\"."],
  ] },
  { tajuk: "Jadual imam dan bilal bulan depan", langkah: [
    ["Buat jadual", "Dalam Pegawai, tekan nama bulan, kemudian \"Bulan baharu\"."],
    ["Beritahu Imam 1 dan Bilal 1", "Imam 1 mengisi bahagian imam dan Bilal 1 mengisi bahagian bilal melalui pautan masing-masing. Anda juga boleh mengisinya."],
    ["Kunci", "Apabila semua hari lengkap, semak sekali lagi dan tekan \"Kunci\". Selepas itu, setiap perubahan direkodkan sebagai penggantian atau tukar tugas."],
    ["Kongsi jadual", "Dalam tab Jadual, tekan \"Kongsi\" di atas. Jadual boleh dihantar sebagai gambar atau dicetak sebagai PDF. Laporan pegawai juga ada di situ."],
  ] },
  { tajuk: "Jika imam atau bilal berubah selepas dikunci", isi: [
    ["Pegawai merekodkan sendiri", "Pegawai boleh menanda ganti atau tukar tugas melalui pautannya. Anda tidak perlu meluluskannya."],
    ["Biro merekodkan", "Dalam Pegawai, tekan hari itu pada jadual, kemudian tekan nama pegawai. Pilih \"Tidak hadir\" atau \"Tukar hari\"."],
    ["Lihat ceritanya", "Dalam tab \"Jadual\", tekan satu hari untuk melihat siapa menggantikan siapa."],
    ["Lihat tugas seorang", "Di bawah jadual, tekan nama pegawai. Tugas pegawai itu sahaja ditonjolkan. Tekan sekali lagi untuk kembali."],
    ["Jangan buka semula rancangan untuk perubahan kecil", "\"Buka semula rancangan\" membuang semua rekod ganti dan tukar tugas bulan itu."],
  ] },
  { tajuk: "Wang daripada bendahari", langkah: [
    ["Buka serahan", "Dalam Bendahari, tekan \"Terima wang\"."],
    ["Pilih tarikh", "Pilih hari pertama dan hari terakhir wang itu digunakan. Jumlahnya dikira daripada jadual. Jika ada program yang ditambah selepas serahan terdahulu, pilih dahulu wang itu untuk apa."],
    ["Sahkan bersama", "Tunjukkan skrin kepada bendahari, yang menyemak jumlah dan menekan \"Sahkan\". Jika bendahari tiada, pilih \"Bendahari tiada, rekod dahulu\"."],
    ["Wang tambahan", "Jika saguhati Pengerusi diserahkan melalui biro, saguhati dinaikkan atau program baharu diadakan, tekan \"Tambahan wang\" dalam skrin yang sama. Jadual dikemas kini sekali."],
  ] },
  { tajuk: "Hujung bulan", langkah: [
    ["Lengkapkan kuliah", "Dalam Bendahari, semak \"Belum dilaporkan\" sehingga tiada lagi yang tinggal."],
    ["Laporan kewangan", "Dalam Bendahari, tekan \"Laporan kewangan\"."],
    ["Laporan pegawai", "Dalam Pegawai, buka tab \"Rekod\", kemudian tekan \"Laporan pegawai\"."],
    ["Salinan data", "Tetapan, kemudian \"Muat turun semua data\". Simpan fail itu di tempat peribadi."],
  ], akhir: "Bendahari dan Pengerusi boleh membuka laporan sendiri melalui pautan masing-masing." },
  { tajuk: "Jika orang bertukar", nota: "Semuanya dalam Tetapan, kemudian \"Pegawai dan AJK\".", isi: [
    ["Imam, bilal, noja atau Pengerusi", "Tekan namanya, kemudian \"Orangnya bertukar\". Masukkan nama baharu dan bulan mula. Cipta dan hantar pautan orang baharu, kemudian batalkan pautan lama selepas tugasnya tamat."],
    ["Bendahari", "Tekan namanya, kemudian \"Bendahari bertukar\". Pautan lama terus tidak berfungsi. Hantar pautan baharu."],
    ["Biro Pendidikan", "Beritahu penjaga sistem. Log masuk baharu dibuka dan yang lama dipadam."],
  ] },
  { tajuk: "Perkara lain", isi: [
    ["Penceramah baharu", "Tetapan, kemudian \"Penceramah dan kitab\". Tekan \"Tambah penceramah\", kemudian isi pengisian, nombor telefon, gambar dan \"Maklumat bayaran\"."],
    ["Program oleh imam dan bilal bertugas", "Isi penceramah sebagai \"Pegawai Bertugas\". Nama imam Maghrib dipaparkan sendiri bagi Majlis Yasin dan Tahlil. Bagi program lain, tekan nama program dalam \"Penceramah dan kitab\", tab Program, kemudian pilih siapa yang mengendalikan."],
    ["Hari tetap penceramah berubah", "Ubah \"Templat mingguan\" untuk bulan baharu. Jadual bulan yang sudah ada perlu disemak juga."],
    ["Ramadan dan hari raya", "Tetapan, kemudian \"Ramadan\". Simpan tarikhnya sebelum jadual bulan itu dibuat. Kuliah Asar dan Qiamullail diisi di situ juga."],
  ] },
  { tajuk: "Masalah biasa", isi: [
    ["Perubahan gagal disimpan", "Semak sambungan internet, kemudian tekan \"Cuba lagi\". Jangan tutup aplikasi dahulu."],
    ["Pegawai kehilangan pautan", "Buka namanya dalam \"Pegawai dan AJK\", kemudian tekan \"Hantar melalui WhatsApp\"."],
    ["PIN dikunci", "Buka nama itu, kemudian tetapkan PIN baharu."],
    ["Tersilap tanda kuliah", "Tekan kuliah itu semula dan pilih yang betul."],
    ["Tersilap ubah imam atau bilal", "Tekan \"Undur\" sebaik sahaja tersilap. Butangnya ada di bawah jadual hari itu."],
  ] },
  { tajuk: "Hubungi penjaga sistem jika", isi: [
    ["Anda terlupa kata laluan", "Penjaga sistem boleh menetapkan yang baharu."],
    ["Keluar mesej yang menyebut SQL", "Hantar tangkapan skrinnya."],
    ["Waktu solat ditulis \"lebih kurang\"", "Takwim tahun baharu belum dimasukkan."],
    ["Rekod hilang atau aplikasi tidak boleh dibuka", "Jangan padam apa-apa. Beritahu dengan segera."],
  ] },
  { tajuk: "Jaga maklumat", isi: [
    ["Kata laluan", "Jangan berkongsi log masuk biro dengan sesiapa."],
    ["Pautan", "Setiap pautan untuk seorang sahaja. Jangan hantar ke dalam kumpulan WhatsApp."],
    ["Akaun bank, telefon dan salinan data", "Ini maklumat sulit penceramah. Guna untuk urusan masjid sahaja."],
  ] },
]
