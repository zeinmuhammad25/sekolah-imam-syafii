// Data resmi Rincian Kertas Kerja Perbulan (RKAS BOSP Reguler) Tahun Anggaran 2027
// Sumber: Dokumen RAPBS Bulanan 1 s/d 12 SD Islam Imam Syafi'i (NPSN: 70059421)

export const BOS_SCHOOL_META = {
  npsn: '70059421',
  schoolName: 'SD ISLAM IMAM SYAFII',
  address: 'Jalan Lembaga Dusun II, Kec. Percut Sei Tuan, Kab. Deli Serdang, Prov. Sumatera Utara',
  fiscalYear: 2027,
  fundingSource: 'BOSP Reguler',
  revenueCode: '4.3.1.01.',
  totalBudget: 54600000,
  signatories: {
    principal: 'Muhammad Khaidir',
    treasurer: 'Angga Surya Darma',
    committee: 'Wahyu Tanoto',
    draftDate: 'Kec. Percut Sei Tuan, 31 Desember 2026',
  },
};

export const BOS_MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

/**
 * 5 Pos Rutin Wajib Setiap Bulan (Januari s/d Desember 2027)
 * Total dasar rutin per bulan = Rp 2.832.000
 */
export const BOS_ROUTINE_MONTHLY_ITEMS = [
  {
    key: 'honor_guru',
    kodeRekening: '5.1.02.02.01.0013',
    kodeProgram: '07.12.04',
    standar: 'Standar Pembiayaan',
    kegiatan: 'Pembayaran Honor Tenaga Penunjang atau Pelaksana',
    uraian: 'Belanja Jasa Tenaga Pendidikan / Honorarium Guru',
    volume: '1',
    satuan: 'bulan',
    tarif: 1820000,
    jumlah: 1820000,
    picRole: 'Semua Guru Non-ASN & Bendahara',
    teacherAwareSummary:
      'Honorarium hanya sah dicairkan bila daftar hadir guru & aktivitas mengajar di bulan berjalan lengkap dan konsisten.',
    requiredReports: [
      'Presensi harian guru (check-in & check-out lengkap di menu Absensi Guru)',
      'Jurnal mengajar / daftar hadir mengajar kelas bulan berjalan',
      'SK pembagian tugas & jadwal mengajar aktif',
      'Bukti tanda terima / transfer honorarium guru bertanda tangan',
    ],
    quickLinks: [
      { label: 'Absen Harian Guru', path: '/dashboard-guru/absensi' },
      { label: 'Rekap Presensi Guru', path: '/dashboard-guru/absensi-rekap' },
    ],
  },
  {
    key: 'langganan_sistem',
    kodeRekening: '5.2.05.08.01.0005',
    kodeProgram: '06.05.16',
    standar: 'Standar Pengelolaan',
    kegiatan: 'Pengelolaan dan Operasional Rutin Sekolah',
    uraian: 'Langganan pengadaan pembelajaran, absensi, rekap nilai, konten sekolah, profil',
    volume: '1',
    satuan: 'bulan',
    tarif: 455000,
    jumlah: 455000,
    picRole: 'Seluruh Guru Kelas/Mapel & Tim Konten Web',
    teacherAwareSummary:
      'Karena aplikasi web pembelajaran, absensi, rekap nilai & konten sekolah dibiayai BOS setiap bulan, seluruh guru WAJIB aktif mengisi data di dashboard agar bukti pemanfaatan aplikasi nyata saat pemeriksaan/SPJ.',
    requiredReports: [
      'Bukti penggunaan Presensi Siswa aktif (scan QR / rekap kehadiran kelas bulanan)',
      'Bukti aktivitas pembelajaran & penilaian (Bank Soal, input nilai E-Raport / Publikasi Nilai)',
      'Update konten web sekolah minimal rutin bulanan (Galeri Siswa, Warta Terbaru, atau Video)',
      'Invoice langganan sistem bulanan + tangkapan layar ringkasan aktivitas sistem',
    ],
    quickLinks: [
      { label: 'Scan / Rekap Presensi Siswa', path: '/dashboard-guru/presensi-siswa/rekap' },
      { label: 'E-Raport', path: '/dashboard-guru/eraport' },
      { label: 'Warta & Galeri', path: '/dashboard-guru/warta' },
    ],
  },
  {
    key: 'internet_dedicated',
    kodeRekening: '5.1.02.02.01.0063',
    kodeProgram: '06.07.05',
    standar: 'Standar Pengelolaan',
    kegiatan: 'Pembayaran Jasa Internet',
    uraian: 'Biaya Layanan Internet Dedicated',
    volume: '1',
    satuan: 'bulan',
    tarif: 255000,
    jumlah: 255000,
    picRole: 'Operator Sekolah & Bendahara',
    teacherAwareSummary:
      'Tagihan internet sekolah wajib dibayar & didokumentasikan sesuai bulan berjalan untuk mendukung Dapodik, ARKAS, dan pembelajaran.',
    requiredReports: [
      'Invoice / tagihan resmi penyedia layanan internet bulan berjalan',
      'Bukti transfer / struk pembayaran lunas atas nama atau lokasi sekolah',
    ],
    quickLinks: [],
  },
  {
    key: 'ekskul_pramuka',
    kodeRekening: '5.1.02.02.01.0029',
    kodeProgram: '03.03.06',
    standar: 'Standar Proses',
    kegiatan: 'Pelaksanaan Ekstrakurikuler Kepramukaan',
    uraian: 'Jasa Pendamping/Fasilitator Non Aparatur Sipil Negara',
    volume: '1',
    satuan: 'orang / bulan',
    tarif: 182000,
    jumlah: 182000,
    picRole: 'Pembina / Pendamping Pramuka & Wali Kelas',
    teacherAwareSummary:
      'Kegiatan Pramuka wajib memiliki bukti pelaksanaan riil setiap bulan (absen siswa + foto kegiatan + jurnal materi).',
    requiredReports: [
      'Daftar hadir peserta didik & pendamping Pramuka tiap pertemuan dalam bulan tersebut',
      'Foto dokumentasi kegiatan latihan (terlihat tanggal/aktivitas siswa)',
      'Jurnal ringkas materi latihan kepramukaan bulanan',
      'Kwitansi tanda terima jasa pendamping Non-ASN (+ FC KTP jika baru)',
    ],
    quickLinks: [],
  },
  {
    key: 'bhl_sarpras',
    kodeRekening: '5.1.02.02.01.0030',
    kodeProgram: '05.08.01',
    standar: 'Standar Sarana dan Prasarana',
    kegiatan: 'Pemeliharaan Prasarana Lahan, Bangunan dan Ruang',
    uraian: 'Tenaga Buruh Harian Lepas (BHL)',
    volume: '1',
    satuan: 'orang / hari',
    tarif: 120000,
    jumlah: 120000,
    picRole: 'Penanggung Jawab Sarpras / Kebersihan & Bendahara',
    teacherAwareSummary:
      'Setiap pemeliharaan/kebersihan harian oleh BHL wajib disertai foto Sebelum–Proses–Sesudah agar lolos verifikasi SPJ sarpras.',
    requiredReports: [
      'Foto kondisi sebelum (0%), saat dikerjakan (50%), dan sesudah selesai (100%)',
      'Catatan uraian pekerjaan harian (tanggal & bagian sekolah yang dirawat)',
      'Kwitansi upah BHL bermeterai/bertanda tangan + fotokopi KTP pekerja',
    ],
    quickLinks: [],
  },
];

// Item berkala / pengadaan khusus di luar 5 pos rutin bulanan
const PERIODIC_ITEMS_BY_MONTH = {
  1: [
    {
      key: 'jan_kertas_minyak',
      kodeRekening: '5.1.02.01.01.0012',
      kodeProgram: '06.05.08',
      standar: 'Standar Pengelolaan',
      kegiatan: 'Pembelian Bahan Habis Pakai Pembelajaran & Administrasi',
      uraian: 'Kertas Minyak-warna',
      volume: '15',
      satuan: 'lembar',
      tarif: 5000,
      jumlah: 75000,
      picRole: 'Guru Pengampu / Bagian Administrasi',
      teacherAwareSummary:
        'Belanja ATK awal semester untuk media/prakarya pembelajaran; wajib nota toko asli dan dokumentasi barang.',
      requiredReports: [
        'Nota/faktur pembelian resmi toko bertanggal Januari 2027 (stempel toko)',
        'Foto barang (15 lembar kertas minyak warna) saat diterima',
        'Bukti serah terima / dokumentasi pemakaian pada kegiatan kelas',
      ],
      quickLinks: [],
    },
  ],
  3: [
    {
      key: 'mar_evaluasi_ekskul',
      kodeRekening: '5.1.02.02.01.0026',
      kodeProgram: '03.04.02',
      standar: 'Standar Proses',
      kegiatan: 'Pelaksanaan Evaluasi Kegiatan Ekstrakurikuler (Triwulan 1)',
      uraian: 'Beban Jasa Tenaga Administrasi-Non ASN',
      volume: '1',
      satuan: 'kegiatan',
      tarif: 234000,
      jumlah: 234000,
      picRole: 'Pembina Ekskul & Koordinator Kesiswaan',
      teacherAwareSummary:
        'Agenda triwulanan (Maret, Juni, Sept, Des). Pembina & guru menyiapkan rekap nilai/capaian ekskul siswa.',
      requiredReports: [
        'Rekap nilai/evaluasi perkembangan peserta ekstrakurikuler Triwulan 1',
        'Daftar hadir rapat/kegiatan evaluasi & notulen singkat hasil evaluasi',
        'Dokumentasi foto kegiatan evaluasi + kwitansi jasa pelaksana',
      ],
      quickLinks: [{ label: 'E-Raport Ekstrakurikuler', path: '/dashboard-guru/eraport' }],
    },
    {
      key: 'mar_laptop',
      kodeRekening: '5.2.02.06.01.0004',
      kodeProgram: '05.09.02',
      standar: 'Standar Sarana dan Prasarana',
      kegiatan: 'Pengadaan Komputer Laptop/Notebook Administrasi & Pembelajaran',
      uraian: 'Pembelian 1 unit laptop untuk keperluan administrasi beserta keperluan sekolah',
      volume: '1',
      satuan: 'pcs',
      tarif: 6000000,
      jumlah: 6000000,
      picRole: 'Kepala Sekolah, Bendahara & Operator Aset/KIB',
      teacherAwareSummary:
        'Belanja Modal Aset Besar (Rp 6 juta): wajib mengikuti mekanisme SIPLah/pajak sesuai ketentuan, dicatat di KIB aset sekolah.',
      requiredReports: [
        'Faktur/invoice resmi pembelian (SIPLah/penyedia resmi) + bukti bayar non-tunai & faktur pajak bila berlaku',
        'Berita Acara Pemeriksaan & Serah Terima Barang (BAST)',
        'Foto unit laptop menyala, dus/spesifikasi & stiker nomor seri/inventaris KIB',
      ],
      quickLinks: [],
    },
    {
      key: 'mar_kisi_soal',
      kodeRekening: '5.1.02.02.01.0026',
      kodeProgram: '08.04.07',
      standar: 'Standar Penilaian Pendidikan',
      kegiatan: 'Penyusunan Kisi-Kisi dan Penyusunan Soal Penilaian/Asesmen Sekolah',
      uraian: 'Beban Jasa Tenaga Administrasi-Non ASN',
      volume: '1',
      satuan: 'orang / bulan / kegiatan',
      tarif: 300000,
      jumlah: 300000,
      picRole: 'Semua Guru Pembuat Soal & Panitia Asesmen',
      teacherAwareSummary:
        'Agenda triwulanan (Maret, Juni, Sept, Des). Guru wajib menyetorkan arsip kisi-kisi & naskah soal sebagai lampiran SPJ asesmen.',
      requiredReports: [
        'Arsip dokumen kisi-kisi soal & naskah soal asesmen dari guru (input juga di Bank Soal)',
        'SK / Surat Tugas panitia penyusun soal & daftar hadir penyusunan',
        'Foto kegiatan penyusunan soal + kwitansi tanda terima',
      ],
      quickLinks: [{ label: 'Bank Soal Guru', path: '/dashboard-guru/soal' }],
    },
  ],
  6: [
    {
      key: 'jun_evaluasi_ekskul',
      kodeRekening: '5.1.02.02.01.0026',
      kodeProgram: '03.04.02',
      standar: 'Standar Proses',
      kegiatan: 'Pelaksanaan Evaluasi Kegiatan Ekstrakurikuler (Triwulan 2)',
      uraian: 'Beban Jasa Tenaga Administrasi-Non ASN',
      volume: '1',
      satuan: 'kegiatan',
      tarif: 234000,
      jumlah: 234000,
      picRole: 'Pembina Ekskul & Wali Kelas',
      teacherAwareSummary:
        'Evaluasi ekskul akhir semester genap; nilai ekskul wajib masuk E-Raport Juni.',
      requiredReports: [
        'Rekap nilai/predikat ekstrakurikuler siswa untuk lampiran E-Raport',
        'Daftar hadir evaluasi, berita acara & foto dokumentasi',
        'Kwitansi jasa pelaksana kegiatan evaluasi',
      ],
      quickLinks: [{ label: 'Input Ekskul di E-Raport', path: '/dashboard-guru/eraport' }],
    },
    {
      key: 'jun_buku_bindo',
      kodeRekening: '5.2.05.01.01.0005',
      kodeProgram: '05.02.03',
      standar: 'Standar Sarana dan Prasarana',
      kegiatan: 'Pengadaan Buku Teks Utama/Pendamping Peserta Didik',
      uraian: 'Pengadaan buku Bahasa Indonesia kelas 1, 2, 3, dan 4',
      volume: '73',
      satuan: 'pcs',
      tarif: 25000,
      jumlah: 1825000,
      picRole: 'Wali Kelas 1–4, Kepala Perpustakaan & Bendahara',
      teacherAwareSummary:
        'Belanja buku teks siswa (73 eksemplar): wajib dicap inventaris perpustakaan sekolah & dibuatkan daftar serah terima ke siswa kelas 1–4.',
      requiredReports: [
        'Faktur pembelian buku resmi (73 pcs) + BAST penerimaan buku',
        'Foto buku setelah tiba & distempel cap inventaris perpustakaan',
        'Daftar tanda terima peminjaman/distribusi buku oleh wali kelas 1, 2, 3, dan 4',
      ],
      quickLinks: [],
    },
    {
      key: 'jun_tinta_sarpras',
      kodeRekening: '5.1.02.01.01.0024',
      kodeProgram: '05.08.02',
      standar: 'Standar Sarana dan Prasarana',
      kegiatan: 'Pengadaan Peralatan Sekolah (Luar Multimedia)',
      uraian: 'Tinta Printer',
      volume: '1',
      satuan: 'pcs',
      tarif: 73000,
      jumlah: 73000,
      picRole: 'Tata Usaha / Operator Administrasi',
      teacherAwareSummary:
        'Pengadaan tinta printer untuk cetak administrasi & rapor kenaikan kelas.',
      requiredReports: [
        'Nota pembelian toko bermeterai/stempel + foto barang',
        'Catatan penggunaan/serah terima barang habis pakai',
      ],
      quickLinks: [],
    },
    {
      key: 'jun_cone_olahraga',
      kodeRekening: '5.1.02.01.01.0034',
      kodeProgram: '05.08.02',
      standar: 'Standar Sarana dan Prasarana',
      kegiatan: 'Pengadaan Peralatan Sekolah (Luar Multimedia)',
      uraian: 'CONE OLAHRAGA-Atlet',
      volume: '1',
      satuan: 'set',
      tarif: 100000,
      jumlah: 100000,
      picRole: 'Guru PJOK & Sarpras',
      teacherAwareSummary:
        'Alat praktik olahraga PJOK wajib dicek kesesuaian fisik oleh guru PJOK sebelum bukti penerimaan ditandatangani.',
      requiredReports: [
        'Nota pembelian resmi + foto set cone olahraga diterima guru PJOK',
        'Catatan inventaris alat peraga PJOK',
      ],
      quickLinks: [],
    },
    {
      key: 'jun_atk_lengkap',
      kodeRekening: '5.1.02.01.01.0024 / 0025 / 0029',
      kodeProgram: '06.05.08',
      standar: 'Standar Pengelolaan',
      kegiatan: 'Pembelian Bahan Habis Pakai (Spidol, Kertas HVS A4, Tinta Printer)',
      uraian: 'Spidol White Board Artline 500 (1 lusin @100rb), Kertas HVS A4 (1 box @280rb), Tinta Printer (1 buah @287rb)',
      volume: '3 item',
      satuan: 'paket ATK',
      tarif: 667000,
      jumlah: 667000,
      picRole: 'Seluruh Guru Kelas & Staf TU',
      teacherAwareSummary:
        'Stok ATK kenaikan kelas & persiapan semester baru; guru yang mengambil spidol/kertas mencatat pada buku pengeluaran ATK.',
      requiredReports: [
        'Nota/faktur resmi rincian 3 barang (Spidol 1 lusin, HVS 1 box, Tinta 1 buah)',
        'Foto ketiga barang saat tiba & bukti distribusi spidol/HVS ke kelas',
      ],
      quickLinks: [],
    },
    {
      key: 'jun_maintenance_sistem',
      kodeRekening: '5.2.05.08.01.0005',
      kodeProgram: '06.05.16',
      standar: 'Standar Pengelolaan',
      kegiatan: 'Maintenance Pengelolaan Operasional Rutin Sekolah',
      uraian: 'Maintenance pengelolaan operasional rutin sekolah (tambahan semesteran)',
      volume: '1',
      satuan: 'orang / bulan / kegiatan',
      tarif: 500000,
      jumlah: 500000,
      picRole: 'Operator Website/Aplikasi & Kepala Sekolah',
      teacherAwareSummary:
        'Anggaran khusus pemeliharaan/pembaruan sistem sekolah di bulan Juni (di luar langganan rutin Rp 455.000).',
      requiredReports: [
        'Laporan hasil maintenance / changelog pembaruan fitur web & aplikasi sekolah',
        'Berita Acara Penyelesaian Pekerjaan + kwitansi/invoice resmi',
      ],
      quickLinks: [],
    },
    {
      key: 'jun_kisi_soal',
      kodeRekening: '5.1.02.02.01.0026',
      kodeProgram: '08.04.07',
      standar: 'Standar Penilaian Pendidikan',
      kegiatan: 'Penyusunan Kisi-Kisi & Soal Asesmen Akhir Semester Genap',
      uraian: 'Beban Jasa Tenaga Administrasi-Non ASN',
      volume: '1',
      satuan: 'orang / bulan / kegiatan',
      tarif: 300000,
      jumlah: 300000,
      picRole: 'Semua Guru Kelas/Mapel & Panitia PAT/SAS',
      teacherAwareSummary:
        'Wajib mengumpulkan arsip kisi-kisi, soal semester genap, dan memastikan nilai E-Raport tuntas di bulan Juni.',
      requiredReports: [
        'Kisi-kisi & master soal penilaian akhir tahun per kelas/mapel',
        'Daftar hadir penyusun, SK panitia & foto dokumentasi',
        'Kwitansi tanda terima jasa pelaksana',
      ],
      quickLinks: [
        { label: 'Bank Soal Guru', path: '/dashboard-guru/soal' },
        { label: 'E-Raport Genap', path: '/dashboard-guru/eraport' },
      ],
    },
  ],
  7: [
    {
      key: 'jul_buku_mtk',
      kodeRekening: '5.2.05.01.01.0006',
      kodeProgram: '05.02.03',
      standar: 'Standar Sarana dan Prasarana',
      kegiatan: 'Pengadaan Buku Teks Utama/Pendamping Peserta Didik',
      uraian: 'Buku Matematika (untuk kelas 1, 2, 3 dan 4)',
      volume: '73',
      satuan: 'pcs',
      tarif: 25000,
      jumlah: 1825000,
      picRole: 'Wali Kelas 1–4 & Kepala Perpustakaan',
      teacherAwareSummary:
        'Awal Tahun Ajaran Baru: wali kelas 1–4 mengecek jumlah eksemplar buku Matematika siswa dan menyerahkan daftar tanda terima siswa.',
      requiredReports: [
        'Faktur pembelian buku Matematika (73 pcs) + BAST',
        'Foto buku berstempel inventaris perpustakaan & daftar pembagian ke siswa kelas 1–4',
      ],
      quickLinks: [],
    },
    {
      key: 'jul_buku_ipa',
      kodeRekening: '5.2.05.01.01.0006',
      kodeProgram: '05.02.05',
      standar: 'Standar Sarana dan Prasarana',
      kegiatan: 'Pengadaan Buku Pengayaan dan Referensi',
      uraian: 'Buku IPA kelas 1, 2, 3 dan 4',
      volume: '73',
      satuan: 'pcs',
      tarif: 25000,
      jumlah: 1825000,
      picRole: 'Wali Kelas 1–4 & Kepala Perpustakaan',
      teacherAwareSummary:
        'Buku pengayaan IPA 73 eksemplar untuk menunjang pembelajaran kelas 1–4 sejak awal tahun ajaran.',
      requiredReports: [
        'Faktur pembelian buku IPA (73 pcs) + BAST',
        'Foto buku berstempel inventaris & daftar distribusi ke siswa/rak kelas',
      ],
      quickLinks: [],
    },
    {
      key: 'jul_peralatan_hek_bola',
      kodeRekening: '5.1.02.01.01.0024 / 0034',
      kodeProgram: '05.08.02',
      standar: 'Standar Sarana dan Prasarana',
      kegiatan: 'Pengadaan Peralatan Sekolah (Isi Hekter & Peralatan Olahraga)',
      uraian: 'Isi Hekter No. 10 (2 pcs + 4 kotak = Rp 30rb), Bola Kaki (2 buah @100rb), Bola Volly SNI (2 pcs @100rb)',
      volume: '1 paket',
      satuan: 'alat & olahraga',
      tarif: 430000,
      jumlah: 430000,
      picRole: 'Guru PJOK & Staf TU',
      teacherAwareSummary:
        'Guru PJOK memeriksa kondisi fisik Bola Kaki (2) & Bola Voli SNI (2) dan membuat berita acara serah terima ke sarpras olahraga.',
      requiredReports: [
        'Nota pembelian resmi (isi hekter, bola kaki, bola voli SNI)',
        'Foto fisik bola & ATK yang diterima + daftar inventaris peralatan olahraga',
      ],
      quickLinks: [],
    },
    {
      key: 'jul_printer',
      kodeRekening: '5.2.02.06.01.0004',
      kodeProgram: '05.09.04',
      standar: 'Standar Sarana dan Prasarana',
      kegiatan: 'Pengadaan Printer, Printer+Scanner, dan Scanner',
      uraian: 'Pembelian printer (1 buah)',
      volume: '1',
      satuan: 'buah',
      tarif: 1660000,
      jumlah: 1660000,
      picRole: 'Kepala Sekolah, Bendahara & Operator Aset',
      teacherAwareSummary:
        'Belanja modal printer wajib dicatat sebagai barang milik sekolah (KIB) dengan bukti faktur & foto uji cetak.',
      requiredReports: [
        'Invoice/nota resmi + bukti pembayaran + BAST',
        'Foto printer terpasang di ruang guru/TU beserta nomor seri & kartu garansi',
      ],
      quickLinks: [],
    },
    {
      key: 'jul_proyektor',
      kodeRekening: '5.2.02.06.01.0004',
      kodeProgram: '05.09.05',
      standar: 'Standar Sarana dan Prasarana',
      kegiatan: 'Pengadaan Proyektor, Layar Proyektor, dan Layar LCD/LED',
      uraian: 'Pembelian pendukung pembelajaran proyektor',
      volume: '1',
      satuan: 'pcs',
      tarif: 3500000,
      jumlah: 3500000,
      picRole: 'Kepala Sekolah, Tim IT/Sarpras & Guru Kelas',
      teacherAwareSummary:
        'Belanja modal proyektor (Rp 3,5 juta): setelah datang wajib difoto saat uji coba di kelas pembelajaran & dicatat di inventaris KIB.',
      requiredReports: [
        'Invoice resmi pembelian proyektor + bukti transfer/SIPLah + faktur pajak bila berlaku',
        'Berita Acara Serah Terima (BAST) & pencatatan inventaris KIB sekolah',
        'Foto unit proyektor lengkap dengan nomor seri & dokumentasi pemakaian pembelajaran di kelas',
      ],
      quickLinks: [],
    },
  ],
  9: [
    {
      key: 'sep_evaluasi_ekskul',
      kodeRekening: '5.1.02.02.01.0026',
      kodeProgram: '03.04.02',
      standar: 'Standar Proses',
      kegiatan: 'Pelaksanaan Evaluasi Kegiatan Ekstrakurikuler (Triwulan 3)',
      uraian: 'Beban Jasa Tenaga Administrasi-Non ASN',
      volume: '1',
      satuan: 'kegiatan',
      tarif: 234000,
      jumlah: 234000,
      picRole: 'Pembina Ekskul & Koordinator Kesiswaan',
      teacherAwareSummary:
        'Evaluasi ekskul Triwulan 3 / tengah semester ganjil; kumpulkan catatan keaktifan siswa.',
      requiredReports: [
        'Rekap keaktifan & capaian peserta ekskul Triwulan 3',
        'Daftar hadir evaluasi, foto kegiatan & kwitansi pelaksana',
      ],
      quickLinks: [],
    },
    {
      key: 'sep_kisi_soal',
      kodeRekening: '5.1.02.02.01.0026',
      kodeProgram: '08.04.07',
      standar: 'Standar Penilaian Pendidikan',
      kegiatan: 'Penyusunan Kisi-Kisi & Soal Penilaian Tengah Semester Ganjil',
      uraian: 'Beban Jasa Tenaga Administrasi-Non ASN',
      volume: '1',
      satuan: 'orang / bulan / kegiatan',
      tarif: 300000,
      jumlah: 300000,
      picRole: 'Semua Guru Kelas/Mapel & Panitia PTS/STS',
      teacherAwareSummary:
        'Wajib mengumpulkan kisi-kisi dan soal asesmen tengah semester ganjil tepat waktu di bulan September.',
      requiredReports: [
        'Kisi-kisi & master soal PTS/STS semester ganjil per mata pelajaran',
        'Daftar hadir penyusun, foto kegiatan & kwitansi tanda terima',
      ],
      quickLinks: [{ label: 'Bank Soal Guru', path: '/dashboard-guru/soal' }],
    },
  ],
  12: [
    {
      key: 'des_evaluasi_ekskul',
      kodeRekening: '5.1.02.02.01.0026',
      kodeProgram: '03.04.02',
      standar: 'Standar Proses',
      kegiatan: 'Pelaksanaan Evaluasi Kegiatan Ekstrakurikuler (Triwulan 4)',
      uraian: 'Beban Jasa Tenaga Administrasi-Non ASN',
      volume: '1',
      satuan: 'kegiatan',
      tarif: 234000,
      jumlah: 234000,
      picRole: 'Pembina Ekskul & Wali Kelas',
      teacherAwareSummary:
        'Evaluasi akhir tahun anggaran & akhir semester ganjil; nilai ekskul wajib masuk E-Raport Desember.',
      requiredReports: [
        'Rekap nilai ekskul semester ganjil untuk E-Raport',
        'Daftar hadir evaluasi, notulen, foto & kwitansi tanda terima',
      ],
      quickLinks: [{ label: 'Input Ekskul di E-Raport', path: '/dashboard-guru/eraport' }],
    },
    {
      key: 'des_kisi_soal',
      kodeRekening: '5.1.02.02.01.0026',
      kodeProgram: '08.04.07',
      standar: 'Standar Penilaian Pendidikan',
      kegiatan: 'Penyusunan Kisi-Kisi & Soal Asesmen Akhir Semester Ganjil',
      uraian: 'Beban Jasa Tenaga Administrasi-Non ASN',
      volume: '1',
      satuan: 'orang / bulan / kegiatan',
      tarif: 300000,
      jumlah: 300000,
      picRole: 'Semua Guru Kelas/Mapel & Panitia PAS/SAS',
      teacherAwareSummary:
        'Wajib menuntaskan arsip kisi-kisi, soal semester ganjil, dan pelaporan tutup buku BOSP akhir tahun.',
      requiredReports: [
        'Kisi-kisi & master soal penilaian akhir semester ganjil per kelas/mapel',
        'Daftar hadir penyusun, foto dokumentasi & kwitansi tanda terima',
      ],
      quickLinks: [
        { label: 'Bank Soal Guru', path: '/dashboard-guru/soal' },
        { label: 'E-Raport Ganjil', path: '/dashboard-guru/eraport' },
      ],
    },
  ],
};

export const BOS_MONTHLY_PLANS = BOS_MONTH_NAMES.map((monthName, idx) => {
  const monthNumber = idx + 1;
  const routineItems = BOS_ROUTINE_MONTHLY_ITEMS.map((item) => ({
    ...item,
    isRoutine: true,
  }));
  const periodicItems = (PERIODIC_ITEMS_BY_MONTH[monthNumber] || []).map((item) => ({
    ...item,
    isRoutine: false,
  }));
  const items = [...routineItems, ...periodicItems];
  const totalAmount = items.reduce((sum, it) => sum + Number(it.jumlah || 0), 0);

  let highlightNote = 'Bulan rutin standar (5 pos wajib bulanan)';
  if (monthNumber === 1) highlightNote = 'Awal tahun + belanja ATK Kertas Minyak';
  else if (monthNumber === 3) highlightNote = 'Triwulan 1 (Evaluasi Ekskul, Kisi-kisi Soal) + Pengadaan Laptop';
  else if (monthNumber === 6) highlightNote = 'Triwulan 2 + Buku B. Indonesia + ATK + Cone PJOK + Maintenance Sistem';
  else if (monthNumber === 7) highlightNote = 'Belanja Terbesar (Tahun Ajaran Baru): Buku MTK & IPA, Bola PJOK, Printer & Proyektor';
  else if (monthNumber === 9) highlightNote = 'Triwulan 3: Evaluasi Ekstrakurikuler + Kisi-kisi & Soal Asesmen';
  else if (monthNumber === 12) highlightNote = 'Triwulan 4 / Tutup Tahun: Evaluasi Ekskul + Kisi-kisi Soal Semester Ganjil';

  return {
    monthNumber,
    monthKey: String(monthNumber).padStart(2, '0'),
    monthName,
    label: `${monthName} 2027`,
    items,
    routineCount: routineItems.length,
    periodicCount: periodicItems.length,
    totalAmount,
    highlightNote,
  };
});
