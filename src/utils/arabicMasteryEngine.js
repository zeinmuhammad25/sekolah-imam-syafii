// Engine Pembelajaran Bahasa Arab Lanjutan (Menuju Baca Kitab Gundul & Paham Artinya)
// 100% client-side (localStorage) — tanpa beban database server.

export const STORAGE_KEY = 'mias_arabic_mastery_v1';

export const PILLARS = [
  { id: 'nahwu', label: 'Nahwu (I’rab)', desc: 'Struktur kalimat & kedudukan kata' },
  { id: 'sharaf', label: 'Sharaf (Wazan)', desc: 'Pola kata & akar 3 huruf' },
  { id: 'mufradat', label: 'Mufradat Kitab', desc: 'Kosakata inti & kata hubung kitab' },
  { id: 'qiraah', label: 'Baca Gundul', desc: 'Membaca tanpa harakat & paham makna' },
];

// ==================== 1. UJIAN PENEMPATAN AWAL (20 SOAL: 5 PER PILAR) ====================
export const PLACEMENT_QUESTIONS = [
  // --- NAHWU (5 soal) ---
  {
    id: 'pl-n1',
    pillar: 'nahwu',
    level: 1,
    prompt: 'Pada kalimat "ذَهَبَ الطَّالِبُ إِلَى الْمَسْجِدِ", apa kedudukan kata الطَّالِبُ?',
    options: ['Mubtada’', 'Fa’il (Subjek)', 'Maf’ul bih', 'Mudhaf ilaih'],
    correctIndex: 1,
    explanation: 'الطَّالِبُ adalah pelaku pekerjaan (pergi) setelah fi’il ذَهَبَ, sehingga menjadi Fa’il dan berharakat akhir dhammah (marfu’).',
  },
  {
    id: 'pl-n2',
    pillar: 'nahwu',
    level: 1,
    prompt: 'Manakah harakat akhir yang tepat untuk kata الْكِتَابَ pada: "قَرَأَ أَحْمَدُ الْكِتَابَ"?',
    options: ['الْكِتَابُ (dhammah)', 'الْكِتَابَ (fathah)', 'الْكِتَابِ (kasrah)', 'الْكِتَابْ (sukun)'],
    correctIndex: 1,
    explanation: 'الْكِتَابَ adalah objek yang dibaca (Maf’ul bih), sehingga wajib manshub dengan tanda fathah.',
  },
  {
    id: 'pl-n3',
    pillar: 'nahwu',
    level: 2,
    prompt: 'Pada susunan Idhafah "بَابُ الْمَسْجِدِ", mengapa الْمَسْجِدِ berharakat akhir kasrah?',
    options: ['Karena didahului huruf jar', 'Karena menjadi Na’at (sifat)', 'Karena menjadi Mudhaf ilaih', 'Karena menjadi Khabar'],
    correctIndex: 2,
    explanation: 'Kata kedua dalam Idhafah (Mudhaf ilaih) hukumnya selalu majrur (di antara tandanya kasrah).',
  },
  {
    id: 'pl-n4',
    pillar: 'nahwu',
    level: 3,
    prompt: 'Jika kalimat "الْعِلْمُ نُورٌ" dimasuki kata إِنَّ, maka menjadi:',
    options: ['إِنَّ الْعِلْمُ نُورٌ', 'إِنَّ الْعِلْمَ نُورٌ', 'إِنَّ الْعِلْمَ نُورًا', 'إِنَّ الْعِلْمِ نُورٌ'],
    correctIndex: 1,
    explanation: 'إِنَّ menashabkan Isim-nya (الْعِلْمَ) dan merafa’kan Khabar-nya (نُورٌ).',
  },
  {
    id: 'pl-n5',
    pillar: 'nahwu',
    level: 3,
    prompt: 'Pada kalimat "لَمْ يَذْهَبْ زَيْدٌ", mengapa fi’il يَذْهَبْ berakhir sukun?',
    options: ['Karena Fi’il Amr', 'Karena didahului huruf jazm لَمْ', 'Karena didahului huruf nashab', 'Karena Mabni'],
    correctIndex: 1,
    explanation: 'لَمْ termasuk huruf jazm yang menjazmkan Fi’il Mudhari’ shahih akhir dengan tanda sukun.',
  },

  // --- SHARAF (5 soal) ---
  {
    id: 'pl-s1',
    pillar: 'sharaf',
    level: 1,
    prompt: 'Apa akar 3 huruf (fi’il tsulatsi) dari kata الْمَدْرَسَةُ (sekolah)?',
    options: ['د - ر - س', 'م - د - ر', 'ر - س - م', 'د - س - ر'],
    correctIndex: 0,
    explanation: 'الْمَدْرَسَةُ berwazan مَفْعَلَةٌ (Isim Makan / tempat) dari akar د-ر-س (belajar).',
  },
  {
    id: 'pl-s2',
    pillar: 'sharaf',
    level: 2,
    prompt: 'Kata كَاتِبٌ (penulis) mengikuti wazan فَاعِلٌ, yang menunjukkan:',
    options: ['Isim Maf’ul (yang ditulis)', 'Isim Fa’il (pelaku)', 'Isim Zaman (waktu)', 'Fi’il Madhi'],
    correctIndex: 1,
    explanation: 'Wazan فَاعِلٌ adalah pola baku Isim Fa’il dari fi’il tiga huruf (pelaku perbuatan).',
  },
  {
    id: 'pl-s3',
    pillar: 'sharaf',
    level: 2,
    prompt: 'Perhatikan perbedaan عَلِمَ (mengetahui) dan عَلَّمَ. Apa arti عَلَّمَ (wazan فَعَّلَ)?',
    options: ['Mengetahui sendiri', 'Mengajarkan (membuat orang lain tahu)', 'Meminta pengetahuan', 'Diketahui'],
    correctIndex: 1,
    explanation: 'Tambahan tasydid pada wazan فَعَّلَ sering bermakna muta’addi / membuat orang lain melakukan (mengajarkan).',
  },
  {
    id: 'pl-s4',
    pillar: 'sharaf',
    level: 3,
    prompt: 'Kata اسْتَغْفَرَ mengikuti wazan اسْتَفْعَلَ. Nuansa makna utama wazan ini adalah:',
    options: ['Saling melakukan', 'Meminta / memohon (Thalab)', 'Menjadi berwarna', 'Dilakukan bersama-sama'],
    correctIndex: 1,
    explanation: 'Wazan اسْتَفْعَلَ (seperti اسْتَغْفَرَ = memohon ampun) umumnya bermakna meminta atau memohon sesuatu.',
  },
  {
    id: 'pl-s5',
    pillar: 'sharaf',
    level: 3,
    prompt: 'Manakah yang merupakan Isim Maf’ul (yang dikenai perbuatan) dari kata فَتَحَ (membuka)?',
    options: ['فَاتِحٌ', 'مَفْتُوحٌ', 'مِفْتَاحٌ', 'فَتْحٌ'],
    correctIndex: 1,
    explanation: 'مَفْتُوحٌ berwazan مَفْعُولٌ (Isim Maf’ul = yang dibuka). فَاتِحٌ adalah Isim Fa’il, مِفْتَاحٌ adalah Isim Alat (kunci).',
  },

  // --- MUFRADAT KITAB (5 soal) ---
  {
    id: 'pl-m1',
    pillar: 'mufradat',
    level: 1,
    prompt: 'Dalam kitab fikih/hadits, kata "يَجِبُ" artinya:',
    options: ['Disunnahkan', 'Wajib / harus', 'Dibolehkan', 'Dilarang'],
    correctIndex: 1,
    explanation: 'يَجِبُ (fi’il mudhari’ dari وَجَبَ) artinya wajib / harus dilakukan.',
  },
  {
    id: 'pl-m2',
    pillar: 'mufradat',
    level: 2,
    prompt: 'Kata hubung "بَلْ" di tengah kalimat kitab bermakna:',
    options: ['Dan kemudian', 'Bahkan / melainkan', 'Kecuali', 'Supaya'],
    correctIndex: 1,
    explanation: 'بَلْ adalah huruf ‘athaf untuk meralat atau menegaskan ("bahkan / melainkan").',
  },
  {
    id: 'pl-m3',
    pillar: 'mufradat',
    level: 2,
    prompt: 'Ungkapan "بِشَرْطِ أَنْ" dalam penjelasan kitab berarti:',
    options: ['Dengan syarat bahwa…', 'Tanpa adanya…', 'Sebagaimana telah lalu…', 'Secara mutlak'],
    correctIndex: 0,
    explanation: 'بِشَرْطِ أَنْ sering dipakai ulama untuk menjelaskan syarat sah suatu amalan.',
  },
  {
    id: 'pl-m4',
    pillar: 'mufradat',
    level: 3,
    prompt: 'Kata "الْمُرَادُ بِهِ" yang sering dijumpai dalam syarah kitab bermakna:',
    options: ['Yang dilarang darinya', 'Yang dimaksud dengannya', 'Yang diriwayatkan olehnya', 'Yang wajib atasnya'],
    correctIndex: 1,
    explanation: 'الْمُرَادُ adalah Isim Maf’ul dari أَرَادَ ("yang dikehendaki/dimaksud").',
  },
  {
    id: 'pl-m5',
    pillar: 'mufradat',
    level: 3,
    prompt: 'Apa arti kata "يَنْبَغِي" dalam nasihat atau adab menuntut ilmu?',
    options: ['Sepatutnya / hendaknya', 'Mustahil terjadi', 'Telah selesai', 'Berbeda pendapat'],
    correctIndex: 0,
    explanation: 'يَنْبَغِي artinya "sepatutnya / hendaknya / seyogyanya".',
  },

  // --- BACA GUNDUL / QIRA'AH (5 soal) ---
  {
    id: 'pl-q1',
    pillar: 'qiraah',
    level: 1,
    prompt: 'Bacalah kalimat gundul: "طلب العلم فريضة على كل مسلم". Apa harakat yang benar untuk kata "العلم"?',
    options: ['الْعِلْمُ (dhammah)', 'الْعِلْمَ (fathah)', 'الْعِلْمِ (kasrah)', 'الْعِلْمْ (sukun)'],
    correctIndex: 2,
    explanation: 'طَلَبُ الْعِلْمِ adalah Idhafah ("menuntut ilmu"), maka الْعِلْمِ sebagai Mudhaf ilaih berharakat kasrah.',
  },
  {
    id: 'pl-q2',
    pillar: 'qiraah',
    level: 2,
    prompt: 'Bacalah: "قال رسول الله صلى الله عليه وسلم". Apa kedudukan kata "رسول" dalam kalimat ini?',
    options: ['Mubtada’', 'Fa’il (subjek dari قال)', 'Maf’ul bih', 'Mudhaf ilaih'],
    correctIndex: 1,
    explanation: 'قَالَ رَسُولُ اللَّهِ — رَسُولُ adalah pelaku yang berkata (Fa’il), maka berharakat akhir dhammah.',
  },
  {
    id: 'pl-q3',
    pillar: 'qiraah',
    level: 2,
    prompt: 'Apa arti tepat dari kalimat gundul: "من سلك طريقا يلتمس فيه علما"?',
    options: [
      'Barang siapa meninggalkan jalan ilmu',
      'Barang siapa menempuh suatu jalan untuk mencari ilmu di dalamnya',
      'Orang yang berjalan di jalan yang gelap',
      'Siapa pun yang menulis kitab ilmu',
    ],
    correctIndex: 1,
    explanation: 'سَلَكَ = menempuh, طَرِيقًا = suatu jalan, يَلْتَمِسُ = mencari, عِلْمًا = ilmu.',
  },
  {
    id: 'pl-q4',
    pillar: 'qiraah',
    level: 3,
    prompt: 'Bacalah: "إنما الأعمال بالنيات". Mengapa "الأعمال" dibaca الْأَعْمَالُ (dhammah), bukan fathah?',
    options: [
      'Karena huruf مَا membatalkan amal إِنَّ (Kaffah), sehingga الْأَعْمَالُ menjadi Mubtada’',
      'Karena menjadi Fa’il',
      'Karena didahului huruf jar',
      'Karena bentuk jamak taksir',
    ],
    correctIndex: 0,
    explanation: 'إِنَّمَا terdiri dari إِنَّ + مَا kaffah (pencegah amal), sehingga kata setelahnya kembali menjadi Mubtada’ marfu’ (الْأَعْمَالُ).',
  },
  {
    id: 'pl-q5',
    pillar: 'qiraah',
    level: 3,
    prompt: 'Bacalah: "لا يدخل الجنة من كان في قلبه مثقال ذرة من كبر". Apa arti "مثقال ذرة"?',
    options: ['Sebesar gunung', 'Sebesar biji sawi / zarrah', 'Sepanjang jalan', 'Sebanyak lautan'],
    correctIndex: 1,
    explanation: 'مِثْقَالُ ذَرَّةٍ artinya timbangan/seberat atom atau butiran sangat kecil (zarrah).',
  },
];

// ==================== 2. KURIKULUM BERJENJANG (6 TAHAP PRAKTIS) ====================
export const CURRICULUM_MODULES = [
  {
    id: 'mod-1',
    order: 1,
    pillar: 'nahwu',
    title: 'Tahap 1: Fondasi I’rab Kalimat Inti',
    levelTag: 'Dasar Kuat',
    summary: 'Menguasai 4 kedudukan paling sering muncul di setiap halaman kitab: Mubtada’-Khabar, Fa’il, Maf’ul Bih, dan Jar-Majrur.',
    formulas: [
      { title: 'Rumus Jumlah Fi’liyyah', rule: 'Fi’il (Kata Kerja) + Fa’il (Dhammah/Marfu’) + Maf’ul Bih (Fathah/Manshub)', example: 'كَتَبَ الطَّالِبُ الدَّرْسَ' },
      { title: 'Rumus Jumlah Ismiyyah', rule: 'Mubtada’ (Ma’rifah, Marfu’) + Khabar (Umumnya Nakirah, Marfu’)', example: 'الْعِلْمُ نَافِعٌ' },
      { title: 'Rumus Huruf Jar', rule: 'Huruf Jar (مِنْ، إِلَى، عَنْ، عَلَى، فِي، بِـ، لِـ) membuat Isim setelahnya Kasrah/Majrur', example: 'فِي الْبَيْتِ • بِالْقَلَمِ' },
    ],
    practice: [
      {
        id: 'm1-q1',
        prompt: 'Pada kalimat "خَلَقَ اللَّهُ السَّمَاءَ", harakat akhir kata السَّمَاءَ adalah fathah karena menjadi:',
        options: ['Fa’il', 'Maf’ul bih', 'Mubtada’', 'Majrur'],
        correctIndex: 1,
        explanation: 'اللَّهُ adalah Fa’il (Pencipta), sedangkan السَّمَاءَ adalah objek ciptaan (Maf’ul bih manshub).',
      },
      {
        id: 'm1-q2',
        prompt: 'Manakah kalimat Jumlah Ismiyyah yang tepat secara Nahwu?',
        options: ['الْمَسْجِدَ كَبِيرٌ', 'الْمَسْجِدُ كَبِيرٌ', 'الْمَسْجِدِ كَبِيرٌ', 'الْمَسْجِدُ كَبِيرًا'],
        correctIndex: 1,
        explanation: 'Mubtada’ (الْمَسْجِدُ) dan Khabar (كَبِيرٌ) sama-sama marfu’ (tanda dasarnya dhammah).',
      },
    ],
  },
  {
    id: 'mod-2',
    order: 2,
    pillar: 'nahwu',
    title: 'Tahap 2: Idhafah & Na’at-Man’ut (Frasa Kitab)',
    levelTag: 'Kunci Frasa',
    summary: 'Membedakan frasa kepemilikan (Idhafah) dan frasa sifat (Na’at-Man’ut) yang hampir selalu muncul dalam judul bab & definisi kitab.',
    formulas: [
      { title: 'Rumus Idhafah', rule: 'Mudhaf (Tanpa ال & Tanpa Tanwin) + Mudhaf Ilaih (Wajib Majrur/Kasrah)', example: 'كِتَابُ الطَّهَارَةِ • رَسُولُ اللَّهِ' },
      { title: 'Rumus Na’at (Sifat)', rule: 'Na’at harus mengikuti Man’ut dalam 4 hal: I’rab, Jenis (Mudzakkar/Muannats), Jumlah, dan Ma’rifah/Nakirah', example: 'الْقَوْلُ السَّدِيدُ • عَمَلٌ صَالِحٌ' },
    ],
    practice: [
      {
        id: 'm2-q1',
        prompt: 'Mengapa pada "بَابُ الصَّلَاةِ" kata بَابُ tidak boleh diberi tanwin (بَابٌ) dan tidak boleh memakai ال (الْبَابُ)?',
        options: ['Karena sebagai Mudhaf', 'Karena sebagai Fa’il', 'Karena sebagai Huruf Jar', 'Karena Jamak'],
        correctIndex: 0,
        explanation: 'Syarat mutlak Mudhaf adalah membuang ال dan membuang tanwin.',
      },
      {
        id: 'm2-q2',
        prompt: 'Lengkapi Na’at yang tepat: "قَرَأْتُ كِتَابًا ..."',
        options: ['مُفِيدٌ', 'مُفِيدًا', 'الْمُفِيدَ', 'مُفِيدٍ'],
        correctIndex: 1,
        explanation: 'كِتَابًا adalah nakirah dan manshub, sehingga Na’at-nya wajib nakirah & manshub pula: مُفِيدًا.',
      },
    ],
  },
  {
    id: 'mod-3',
    order: 3,
    pillar: 'nahwu',
    title: 'Tahap 3: Amil Nawasikh & I’rab Fi’il Mudhari’',
    levelTag: 'Menengah',
    summary: 'Menguasai pengaruh كَانَ, إِنَّ, serta huruf nashab (أَنْ، لَنْ، كَيْ) dan huruf jazm (لَمْ، لَا النَّاهِيَة) yang mengubah harakat kalimat.',
    formulas: [
      { title: 'كَانَ vs إِنَّ', rule: 'كَانَ: merafa’kan Isim & menashabkan Khabar | إِنَّ: menashabkan Isim & merafa’kan Khabar', example: 'كَانَ زَيْدٌ قَائِمًا • إِنَّ زَيْدًا قَائِمٌ' },
      { title: 'Nashab & Jazm Fi’il', rule: 'أَنْ/لَنْ + Mudhari’ = Fathah | لَمْ/لَا نَاهِيَة + Mudhari’ = Sukun (atau buang nun/huruf illah)', example: 'لَنْ يَنْجَحَ • لَمْ يَكْتُبْ' },
    ],
    practice: [
      {
        id: 'm3-q1',
        prompt: 'Pilih susunan yang benar setelah kemasukan كَانَ:',
        options: ['كَانَ الْمُؤْمِنُ صَابِرٌ', 'كَانَ الْمُؤْمِنَ صَابِرٌ', 'كَانَ الْمُؤْمِنُ صَابِرًا', 'كَانَ الْمُؤْمِنِ صَابِرًا'],
        correctIndex: 2,
        explanation: 'كَانَ mengangkat Isim-nya (الْمُؤْمِنُ) dan menashabkan Khabar-nya (صَابِرًا).',
      },
      {
        id: 'm3-q2',
        prompt: 'Pada kalimat "أُرِيدُ أَنْ أَتَعَلَّمَ الْعَرَبِيَّةَ", mengapa أَتَعَلَّمَ berakhir fathah?',
        options: ['Karena Fi’il Madhi', 'Karena didahului huruf nashab أَنْ', 'Karena menjadi Khabar', 'Karena Mudhaf'],
        correctIndex: 1,
        explanation: 'أَنْ adalah huruf nashab yang membuat Fi’il Mudhari’ setelahnya berharakat fathah.',
      },
    ],
  },
  {
    id: 'mod-4',
    order: 4,
    pillar: 'sharaf',
    title: 'Tahap 4: Mesin Sharaf (Wazan Mazid & Makna)',
    levelTag: 'Inti Kosakata',
    summary: 'Mengenal pola kata turunan agar dari 1 akar kata Anda otomatis paham puluhan kata lain di dalam kitab.',
    formulas: [
      { title: 'أَفْعَلَ & فَعَّلَ', rule: 'Sering mengubah fi’il lazim menjadi transitif (membuat/menjadikan)', example: 'نَزَلَ (turun) → أَنْزَلَ (menurunkan)' },
      { title: 'تَفَعَّلَ & تَفَاعَلَ', rule: 'Sering bermakna refleksif (melakukan bertahap) atau saling berinteraksi', example: 'عَلِمَ → تَعَلَّمَ (belajar) • عَاوَنَ → تَعَاوَنَ (saling menolong)' },
      { title: 'اسْتَفْعَلَ', rule: 'Bermakna meminta, memohon, atau menganggap', example: 'غَفَرَ → اسْتَغْفَرَ (memohon ampun)' },
    ],
    practice: [
      {
        id: 'm4-q1',
        prompt: 'Jika نَصَرَ artinya "menolong", maka arti اِسْتَنْصَرَ (wazan اسْتَفْعَلَ) adalah:',
        options: ['Ditolong', 'Meminta pertolongan', 'Saling menolong', 'Penolong'],
        correctIndex: 1,
        explanation: 'Wazan اسْتَفْعَلَ menunjukkan thalab (meminta/memohon), sehingga اِسْتَنْصَرَ = meminta pertolongan.',
      },
      {
        id: 'm4-q2',
        prompt: 'Manakah Isim Maf’ul ("yang dihormati") dari fi’il أَكْرَمَ (wazan أَفْعَلَ)?',
        options: ['مُكْرِمٌ', 'مُكْرَمٌ', 'كَرِيمٌ', 'إِكْرَامٌ'],
        correctIndex: 1,
        explanation: 'Untuk fi’il lebih dari 3 huruf, Isim Fa’il berawalan مُـ dengan kasrah sebelum akhir (مُكْرِمٌ), sedangkan Isim Maf’ul dengan fathah sebelum akhir (مُكْرَمٌ).',
      },
    ],
  },
  {
    id: 'mod-5',
    order: 5,
    pillar: 'mufradat',
    title: 'Tahap 5: Kata Kunci & Pola Kalimat Kitab Ulama',
    levelTag: 'Jembatan Kitab',
    summary: 'Menguasai struktur ungkapan yang paling sering dipakai penulis kitab fikih, aqidah, dan syarah hadits.',
    formulas: [
      { title: 'Pola Syarat & Hukum', rule: 'مَنْ + Fi’il Syarat (Jazm) + Jawab Syarat (Jazm)', example: 'مَنْ يَجْتَهِدْ يَنْجَحْ' },
      { title: 'Pola Pengecualian & Penegasan', rule: 'لَا ... إِلَّا ... (Tidak ... kecuali ...) | إِنَّمَا (Hanyalah)', example: 'لَا إِكْرَاهَ فِي الدِّينِ • إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ' },
    ],
    practice: [
      {
        id: 'm5-q1',
        prompt: 'Ungkapan kitab "أَمَّا بَعْدُ" berfungsi sebagai:',
        options: ['Penutup kitab', 'Transisi dari mukadimah ke inti bahasan ("Adapun setelah itu")', 'Kalimat tanya', 'Doa penutup'],
        correctIndex: 1,
        explanation: 'أَمَّا بَعْدُ adalah ungkapan baku dalam kitab dan khutbah untuk memasuki pokok bahasan.',
      },
      {
        id: 'm5-q2',
        prompt: 'Dalam syarah kitab, singkatan/kalimat "أَيْ" di tengah penjelasan berarti:',
        options: ['Atau (pilihan)', 'Yakni / maksudnya', 'Kecuali', 'Meskipun'],
        correctIndex: 1,
        explanation: 'أَيْ dipakai mualif/pensyarah untuk menafsirkan kata sebelumnya ("yakni / maksudnya").',
      },
    ],
  },
  {
    id: 'mod-6',
    order: 6,
    pillar: 'qiraah',
    title: 'Tahap 6: Membaca Kitab Gundul Mandiri',
    levelTag: 'Mahir',
    summary: 'Menggabungkan Nahwu + Sharaf + Konteks untuk membaca potongan kitab klasik tanpa harakat dengan percaya diri.',
    formulas: [
      { title: 'Checklist 3 Detik Baca Gundul', rule: '1) Cek jenis kata (Isim/Fi’il/Harf) → 2) Cek Amil di depannya → 3) Pastikan makna logis', example: 'قَالَ النَّبِيُّ ﷺ • طَلَبُ الْعِلْمِ فَرِيضَةٌ' },
    ],
    practice: [
      {
        id: 'm6-q1',
        prompt: 'Pada teks gundul "المسلم أخو المسلم لا يظلمه ولا يسلمه", kata "أخو" dibaca marfu’ dengan huruf و karena:',
        options: ['Asma’ul Khamsah sebagai Khabar', 'Jamak Mudzakkar Salim', 'Maf’ul bih', 'Mudhaf ilaih'],
        correctIndex: 0,
        explanation: 'أَخُو termasuk Asma’ul Khamsah yang tanda rafa’-nya huruf و (berkedudukan sebagai Khabar dari الْمُسْلِمُ).',
      },
    ],
  },
];

// ==================== 3. LATIHAN TASYKIL (HARAKAT AKHIR + ALASAN I'RAB) ====================
export const TASYKIL_DRILLS = [
  {
    id: 'ts-1',
    level: 'Dasar',
    sentenceGundul: 'طلب العلم فريضة على كل مسلم',
    targetWordGundul: 'العلم',
    sentenceHarakaat: 'طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ',
    correctHarakat: 'kasrah',
    correctReason: 'Mudhaf ilaih (majrur)',
    reasonOptions: ['Fa’il (marfu’)', 'Maf’ul bih (manshub)', 'Mudhaf ilaih (majrur)', 'Khabar (marfu’)'],
    translation: 'Menuntut ilmu itu wajib atas setiap muslim.',
  },
  {
    id: 'ts-2',
    level: 'Dasar',
    sentenceGundul: 'يحفظ الطالب القرآن في المسجد',
    targetWordGundul: 'القرآن',
    sentenceHarakaat: 'يَحْفَظُ الطَّالِبُ الْقُرْآنَ فِي الْمَسْجِدِ',
    correctHarakat: 'fathah',
    correctReason: 'Maf’ul bih (manshub)',
    reasonOptions: ['Fa’il (marfu’)', 'Maf’ul bih (manshub)', 'Mudhaf ilaih (majrur)', 'Na’at (marfu’)'],
    translation: 'Pelajar itu menghafal Al-Qur’an di masjid.',
  },
  {
    id: 'ts-3',
    level: 'Dasar',
    sentenceGundul: 'نزل المطر من السماء',
    targetWordGundul: 'المطر',
    sentenceHarakaat: 'نَزَلَ الْمَطَرُ مِنَ السَّمَاءِ',
    correctHarakat: 'dhammah',
    correctReason: 'Fa’il (marfu’)',
    reasonOptions: ['Fa’il (marfu’)', 'Maf’ul bih (manshub)', 'Isim majrur', 'Isim Inna'],
    translation: 'Hujan turun dari langit.',
  },
  {
    id: 'ts-4',
    level: 'Menengah',
    sentenceGundul: 'إن الله يحب التوابين',
    targetWordGundul: 'الله',
    sentenceHarakaat: 'إِنَّ اللَّهَ يُحِبُّ التَّوَّابِينَ',
    correctHarakat: 'fathah',
    correctReason: 'Isim Inna (manshub)',
    reasonOptions: ['Mubtada’ (marfu’)', 'Isim Inna (manshub)', 'Fa’il (marfu’)', 'Mudhaf ilaih (majrur)'],
    translation: 'Sesungguhnya Allah mencintai orang-orang yang bertaubat.',
  },
  {
    id: 'ts-5',
    level: 'Menengah',
    sentenceGundul: 'لم يلد ولم يولد',
    targetWordGundul: 'يلد',
    sentenceHarakaat: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
    correctHarakat: 'sukun',
    correctReason: 'Fi’il Mudhari’ majzum karena لَمْ',
    reasonOptions: ['Fi’il Amr', 'Fi’il Mudhari’ majzum karena لَمْ', 'Fi’il Madhi mabni', 'Maf’ul bih'],
    translation: 'Dia tiada beranak dan tidak pula diperanakkan.',
  },
  {
    id: 'ts-6',
    level: 'Lanjut',
    sentenceGundul: 'اتق الله حيثما كنت',
    targetWordGundul: 'الله',
    sentenceHarakaat: 'اتَّقِ اللَّهَ حَيْثُمَا كُنْتَ',
    correctHarakat: 'fathah',
    correctReason: 'Maf’ul bih (manshub)',
    reasonOptions: ['Fa’il (marfu’)', 'Maf’ul bih (manshub)', 'Mubtada’ (marfu’)', 'Khabar Kana'],
    translation: 'Bertakwalah kepada Allah di mana saja engkau berada.',
  },
];

// ==================== 4. BEDAH KITAB BERJENJANG (GRADED KITAB READER) ====================
export const KITAB_TEXTS = [
  {
    id: 'kitab-1',
    title: 'Hadits Niat (Arba’in Nawawi #1)',
    source: 'HR. Bukhari & Muslim',
    level: 'Level 1 • Dasar',
    translation: 'Sesungguhnya setiap amalan tergantung pada niatnya, dan sesungguhnya bagi setiap orang apa yang ia niatkan.',
    tokens: [
      { gundul: 'إنما', harakat: 'إِنَّمَا', root: '—', wazan: 'Harf', pos: 'Harf Taukid + Ma Kaffah', irab: 'Membatalkan amal إِنَّ (membatasi/penegasan)', meaning: 'Sesungguhnya hanyalah' },
      { gundul: 'الأعمال', harakat: 'الْأَعْمَالُ', root: 'ع-م-ل', wazan: 'أَفْعَال', pos: 'Isim (Jamak Taksir)', irab: 'Mubtada’ marfu’ (dhammah)', meaning: 'amalan-amalan' },
      { gundul: 'بالنيات', harakat: 'بِالنِّيَّاتِ', root: 'ن-و-ي', wazan: 'فِعْلَات', pos: 'Jar + Majrur', irab: 'Syibhul jumlah sebagai Khabar', meaning: 'tergantung pada niat' },
      { gundul: 'وإنما', harakat: 'وَإِنَّمَا', root: '—', wazan: 'Harf', pos: '‘Athaf + Harf Hashr', irab: 'Penghubung dan penegas', meaning: 'dan sesungguhnya hanyalah' },
      { gundul: 'لكل', harakat: 'لِكُلِّ', root: 'ك-ل-ل', wazan: 'فُعْل', pos: 'Jar + Majrur', irab: 'Khabar muqaddam (didahulukan)', meaning: 'bagi setiap' },
      { gundul: 'امرئ', harakat: 'امْرِئٍ', root: 'م-ر-أ', wazan: 'فِعْل', pos: 'Isim', irab: 'Mudhaf ilaih majrur (kasrah)', meaning: 'seseorang' },
      { gundul: 'ما', harakat: 'مَا', root: '—', wazan: 'Isim Maushul', pos: 'Isim Maushul', irab: 'Mubtada’ muakhkhar (di posisi rafa’)', meaning: 'apa yang' },
      { gundul: 'نوى', harakat: 'نَوَى', root: 'ن-و-ي', wazan: 'فَعَلَ', pos: 'Fi’il Madhi', irab: 'Shilah maushul (fa’il dhamir هُوَ)', meaning: 'ia niatkan' },
    ],
  },
  {
    id: 'kitab-2',
    title: 'Definisi Kalam (Matan Al-Ajurrumiyah)',
    source: 'Matan Al-Ajurrumiyah',
    level: 'Level 2 • Menengah',
    translation: 'Kalam adalah lafazh yang tersusun, memberi faedah (makna sempurna), lagi disengaja dengan bahasa Arab.',
    tokens: [
      { gundul: 'الكلام', harakat: 'الْكَلَامُ', root: 'ك-ل-م', wazan: 'فَعَال', pos: 'Isim Ma’rifah', irab: 'Mubtada’ marfu’ (dhammah)', meaning: 'Kalam (kalimat)' },
      { gundul: 'هو', harakat: 'هُوَ', root: '—', wazan: 'Dhamir', pos: 'Dhamir Fashl / Mubtada’ ke-2', irab: 'Penegas Mubtada’', meaning: 'ia adalah' },
      { gundul: 'اللفظ', harakat: 'اللَّفْظُ', root: 'ل-ف-ظ', wazan: 'فَعْل', pos: 'Isim', irab: 'Khabar marfu’ (dhammah)', meaning: 'lafazh / ucapan' },
      { gundul: 'المركب', harakat: 'الْمُرَكَّبُ', root: 'ر-ك-ب', wazan: 'مُفَعَّل', pos: 'Isim Maf’ul', irab: 'Na’at ke-1 marfu’', meaning: 'yang tersusun' },
      { gundul: 'المفيد', harakat: 'الْمُفِيدُ', root: 'ف-ي-د', wazan: 'مُفْعِل', pos: 'Isim Fa’il (Mazid)', irab: 'Na’at ke-2 marfu’', meaning: 'yang memberi faedah' },
      { gundul: 'بالوضع', harakat: 'بِالْوَضْعِ', root: 'و-ض-ع', wazan: 'فَعْل', pos: 'Jar + Majrur', irab: 'Muta’alliq (terkait) dengan الْمُفِيدُ', meaning: 'dengan kesengajaan (bahasa Arab)' },
    ],
  },
  {
    id: 'kitab-3',
    title: 'Pokok Agama & Ilmu (Al-Ushul Ats-Tsalatsah)',
    source: 'Al-Ushul Ats-Tsalatsah',
    level: 'Level 3 • Kitab Gundul',
    translation: 'Ketahuilah, semoga Allah merahmatimu, bahwa wajib atas kita mempelajari empat perkara: yang pertama adalah ilmu.',
    tokens: [
      { gundul: 'اعلم', harakat: 'اعْلَمْ', root: 'ع-ل-م', wazan: 'اِفْعَلْ', pos: 'Fi’il Amr', irab: 'Mabni ‘ala sukun (fa’il: أَنْتَ)', meaning: 'Ketahuilah' },
      { gundul: 'رحمك', harakat: 'رَحِمَكَ', root: 'ر-ح-م', wazan: 'فَعِلَ', pos: 'Fi’il Madhi + Dhomir', irab: 'Kalimat doa; كَ = Maf’ul bih', meaning: 'semoga merahmatimu' },
      { gundul: 'الله', harakat: 'اللَّهُ', root: 'أ-ل-ه', wazan: 'Lafzhul Jalalah', pos: 'Isim', irab: 'Fa’il marfu’ (dhammah)', meaning: 'Allah' },
      { gundul: 'أنه', harakat: 'أَنَّهُ', root: '—', wazan: 'Harf + Dhomir', pos: 'أَنَّ + Dhomir Sya’n', irab: 'Mashdar muawwal sebagai Maf’ul bih dari اعْلَمْ', meaning: 'bahwasanya' },
      { gundul: 'يجب', harakat: 'يَجِبُ', root: 'و-ج-ب', wazan: 'يَفْعِلُ', pos: 'Fi’il Mudhari’', irab: 'Marfu’ (dhammah)', meaning: 'wajib' },
      { gundul: 'علينا', harakat: 'عَلَيْنَا', root: '—', wazan: 'Harf + Dhomir', pos: 'Jar + Majrur', irab: 'Berkaitan dengan يَجِبُ', meaning: 'atas kita' },
      { gundul: 'تعلم', harakat: 'تَعَلُّمُ', root: 'ع-ل-م', wazan: 'تَفَعُّل', pos: 'Mashdar (Isim)', irab: 'Fa’il dari يَجِبُ (dhammah)', meaning: 'mempelajari' },
      { gundul: 'أربع', harakat: 'أَرْبَعِ', root: 'ر-ب-ع', wazan: 'أَفْعَل', pos: 'Isim ‘Adad', irab: 'Mudhaf ilaih majrur (kasrah)', meaning: 'empat' },
      { gundul: 'مسائل', harakat: 'مَسَائِلَ', root: 'س-أ-ل', wazan: 'مَفَاعِل', pos: 'Isim Mamnu’ minash-Sharf', irab: 'Mudhaf ilaih majrur dengan fathah', meaning: 'perkara / masalah' },
    ],
    multiTasykil: [
      { tokenIdx: 2, word: 'الله', correct: 'dhammah', reason: 'Fa’il dari رَحِمَ' },
      { tokenIdx: 6, word: 'تعلم', correct: 'dhammah', reason: 'Fa’il dari يَجِبُ' },
      { tokenIdx: 7, word: 'أربع', correct: 'kasrah', reason: 'Mudhaf ilaih dari تَعَلُّمُ' },
    ],
    comprehension: {
      prompt: 'Apa maksud utama dari kalimat kitab di atas?',
      options: [
        'Ketahuilah, semoga Allah merahmatimu, bahwa wajib atas kita mempelajari empat perkara.',
        'Ketahuilah bahwa Allah memerintahkan kita menulis empat kitab.',
        'Semoga Allah merahmati empat orang penuntut ilmu.',
        'Wajib bagi kita menghafal empat hadits setiap hari.',
      ],
      correctIndex: 0,
    },
  },
  {
    id: 'kitab-4',
    title: 'Menuntut Ilmu & Kemudahan Jalan Surga',
    source: 'HR. Muslim (Arba’in #36)',
    level: 'Level 2 • Hadits',
    translation: 'Barang siapa menempuh suatu jalan untuk mencari ilmu di dalamnya, niscaya Allah mudahkan baginya jalan menuju surga.',
    tokens: [
      { gundul: 'من', harakat: 'مَنْ', root: '—', wazan: 'Isim Syarat', pos: 'Isim Syarat Jazim', irab: 'Mubtada’ (menjazmkan dua fi’il)', meaning: 'Barang siapa' },
      { gundul: 'سلك', harakat: 'سَلَكَ', root: 'س-ل-ك', wazan: 'فَعَلَ', pos: 'Fi’il Madhi', irab: 'Fi’il Syarat (mahal jazm)', meaning: 'menempuh' },
      { gundul: 'طريقا', harakat: 'طَرِيقًا', root: 'ط-ر-ق', wazan: 'فَعِيل', pos: 'Isim Nakirah', irab: 'Maf’ul bih manshub (fathah)', meaning: 'suatu jalan' },
      { gundul: 'يلتمس', harakat: 'يَلْتَمِسُ', root: 'ل-م-س', wazan: 'يَفْتَعِلُ', pos: 'Fi’il Mudhari’', irab: 'Marfu’ (dhammah), sifat dari طَرِيقًا', meaning: 'ia mencari' },
      { gundul: 'فيه', harakat: 'فِيهِ', root: '—', wazan: 'Harf + Dhomir', pos: 'Jar + Majrur', irab: 'Keterangan tempat (kembali ke طَرِيقًا)', meaning: 'di dalamnya' },
      { gundul: 'علما', harakat: 'عِلْمًا', root: 'ع-ل-م', wazan: 'فِعْل', pos: 'Isim Nakirah', irab: 'Maf’ul bih manshub (fathah)', meaning: 'ilmu' },
      { gundul: 'سهل', harakat: 'سَهَّلَ', root: 'س-ه-ل', wazan: 'فَعَّلَ', pos: 'Fi’il Madhi (Mazid)', irab: 'Jawab Syarat (mahal jazm)', meaning: 'memudahkan' },
      { gundul: 'الله', harakat: 'اللَّهُ', root: 'أ-ل-ه', wazan: 'Lafzhul Jalalah', pos: 'Isim', irab: 'Fa’il marfu’ (dhammah)', meaning: 'Allah' },
      { gundul: 'له', harakat: 'لَهُ', root: '—', wazan: 'Harf + Dhomir', pos: 'Jar + Majrur', irab: 'Untuknya (kembali ke مَنْ)', meaning: 'baginya' },
      { gundul: 'طريقا', harakat: 'طَرِيقًا', root: 'ط-ر-ق', wazan: 'فَعِيل', pos: 'Isim Nakirah', irab: 'Maf’ul bih manshub (fathah)', meaning: 'jalan' },
      { gundul: 'إلى', harakat: 'إِلَى', root: '—', wazan: 'Harf Jar', pos: 'Harf Jar', irab: 'Menjarrkan kata setelahnya', meaning: 'menuju' },
      { gundul: 'الجنة', harakat: 'الْجَنَّةِ', root: 'ج-ن-ن', wazan: 'فَعْلَة', pos: 'Isim Ma’rifah', irab: 'Isim Majrur (kasrah)', meaning: 'surga' },
    ],
    multiTasykil: [
      { tokenIdx: 2, word: 'طريقا', correct: 'fathah', reason: 'Maf’ul bih dari سَلَكَ' },
      { tokenIdx: 7, word: 'الله', correct: 'dhammah', reason: 'Fa’il dari سَهَّلَ' },
      { tokenIdx: 11, word: 'الجنة', correct: 'kasrah', reason: 'Isim majrur setelah إِلَى' },
    ],
    comprehension: {
      prompt: 'Apa arti yang tepat untuk hadits gundul di atas?',
      options: [
        'Barang siapa menempuh suatu jalan untuk mencari ilmu, niscaya Allah mudahkan baginya jalan ke surga.',
        'Barang siapa membangun jalan di surga, maka ia mendapatkan ilmu.',
        'Allah mewajibkan orang berilmu untuk berjalan di jalan yang lurus.',
        'Orang yang meninggalkan ilmu akan kesulitan menempuh jalan.',
      ],
      correctIndex: 0,
    },
  },
  {
    id: 'kitab-5',
    title: 'Rukun Wudhu (Matan Safinatun Najah)',
    source: 'Safinatun Najah (Fikih)',
    level: 'Level 2 • Fikih',
    translation: 'Fardhu-fardhu wudhu itu ada enam: pertama niat, kedua membasuh wajah, ketiga membasuh kedua tangan beserta siku.',
    tokens: [
      { gundul: 'فروض', harakat: 'فُرُوضُ', root: 'ف-ر-ض', wazan: 'فُعُول', pos: 'Isim (Jamak Taksir)', irab: 'Mubtada’ marfu’ (Mudhaf)', meaning: 'Fardhu-fardhu' },
      { gundul: 'الوضوء', harakat: 'الْوُضُوءِ', root: 'و-ض-أ', wazan: 'فُعُول', pos: 'Isim', irab: 'Mudhaf ilaih majrur (kasrah)', meaning: 'wudhu' },
      { gundul: 'ستة', harakat: 'سِتَّةٌ', root: 'س-ت-ت', wazan: 'فِعْلَة', pos: 'Isim ‘Adad', irab: 'Khabar marfu’ (dhammah)', meaning: 'ada enam' },
      { gundul: 'الأول', harakat: 'الْأَوَّلُ', root: 'أ-و-ل', wazan: 'أَفْعَل', pos: 'Isim', irab: 'Mubtada’ marfu’', meaning: 'yang pertama' },
      { gundul: 'النية', harakat: 'النِّيَّةُ', root: 'ن-و-ي', wazan: 'فِعْلَة', pos: 'Isim', irab: 'Khabar marfu’ (dhammah)', meaning: 'niat' },
      { gundul: 'والثاني', harakat: 'وَالثَّانِي', root: 'ث-ن-ي', wazan: 'فَاعِل', pos: 'Isim Manqush', irab: 'Mubtada’ marfu’ (dhammah muqaddarah)', meaning: 'dan yang kedua' },
      { gundul: 'غسل', harakat: 'غَسْلُ', root: 'غ-س-ل', wazan: 'فَعْل', pos: 'Mashdar', irab: 'Khabar marfu’ (Mudhaf)', meaning: 'membasuh' },
      { gundul: 'الوجه', harakat: 'الْوَجْهِ', root: 'و-ج-ه', wazan: 'فَعْل', pos: 'Isim', irab: 'Mudhaf ilaih majrur (kasrah)', meaning: 'wajah' },
    ],
    multiTasykil: [
      { tokenIdx: 0, word: 'فروض', correct: 'dhammah', reason: 'Mubtada’ marfu’' },
      { tokenIdx: 1, word: 'الوضوء', correct: 'kasrah', reason: 'Mudhaf ilaih majrur' },
      { tokenIdx: 7, word: 'الوجه', correct: 'kasrah', reason: 'Mudhaf ilaih dari غَسْلُ' },
    ],
    comprehension: {
      prompt: 'Apa kesimpulan hukum fikih dari teks gundul tersebut?',
      options: [
        'Fardhu wudhu ada enam; yang pertama niat dan yang kedua membasuh wajah.',
        'Sunnah wudhu ada enam; dimulai dari membasuh kedua tangan.',
        'Wudhu batal jika meninggalkan enam perkara sunnah.',
        'Membasuh wajah hanya wajib jika tidak ada niat.',
      ],
      correctIndex: 0,
    },
  },
  {
    id: 'kitab-6',
    title: 'Menjaga Lisan & Tangan (HR. Bukhari)',
    source: 'Hadits Adab & Akhlak',
    level: 'Level 3 • Hadits',
    translation: 'Seorang muslim sejati adalah orang yang kaum muslimin selamat dari gangguan lisan dan tangannya.',
    tokens: [
      { gundul: 'المسلم', harakat: 'الْمُسْلِمُ', root: 'س-ل-م', wazan: 'مُفْعِل', pos: 'Isim Fa’il (Mazid)', irab: 'Mubtada’ marfu’ (dhammah)', meaning: 'Seorang muslim' },
      { gundul: 'من', harakat: 'مَنْ', root: '—', wazan: 'Isim Maushul', pos: 'Isim Maushul', irab: 'Khabar (mahal rafa’)', meaning: 'adalah orang yang' },
      { gundul: 'سلم', harakat: 'سَلِمَ', root: 'س-ل-م', wazan: 'فَعِلَ', pos: 'Fi’il Madhi', irab: 'Shilah maushul', meaning: 'selamat' },
      { gundul: 'المسلمون', harakat: 'الْمُسْلِمُونَ', root: 'س-ل-م', wazan: 'مُفْعِلُون', pos: 'Jamak Mudzakkar Salim', irab: 'Fa’il marfu’ dengan huruf و', meaning: 'kaum muslimin' },
      { gundul: 'من', harakat: 'مِنْ', root: '—', wazan: 'Harf Jar', pos: 'Harf Jar', irab: 'Menjarrkan kata setelahnya', meaning: 'dari' },
      { gundul: 'لسانه', harakat: 'لِسَانِهِ', root: 'ل-س-ن', wazan: 'فِعَال', pos: 'Isim + Dhomir', irab: 'Majrur (kasrah); هِ Mudhaf ilaih', meaning: 'lisannya' },
      { gundul: 'ويده', harakat: 'وَيَدِهِ', root: 'ي-د-ي', wazan: 'فَعْل', pos: '‘Athaf + Isim + Dhomir', irab: 'Ma’thuf majrur (kasrah)', meaning: 'dan tangannya' },
    ],
    multiTasykil: [
      { tokenIdx: 0, word: 'المسلم', correct: 'dhammah', reason: 'Mubtada’ marfu’' },
      { tokenIdx: 5, word: 'لسانه', correct: 'kasrah', reason: 'Isim majrur setelah مِنْ' },
      { tokenIdx: 6, word: 'ويده', correct: 'kasrah', reason: 'Ma’thuf kepada لِسَانِهِ yang majrur' },
    ],
    comprehension: {
      prompt: 'Apa makna utama dari hadits di atas?',
      options: [
        'Muslim yang baik adalah yang kaum muslimin selamat dari gangguan lisan dan tangannya.',
        'Setiap muslim wajib memberi salam dengan tangan dan lisannya.',
        'Kaum muslimin harus belajar bahasa Arab dengan lisan yang fasih.',
        'Diam lebih utama daripada berbicara dengan sesama muslim.',
      ],
      correctIndex: 0,
    },
  },
  {
    id: 'kitab-7',
    title: 'Kaidah Ibadah & Tauhid (Al-Qawa’id Al-Arba’)',
    source: 'Al-Qawa’id Al-Arba’ (Aqidah)',
    level: 'Level 3 • Aqidah',
    translation: 'Ketahuilah bahwa ibadah tidak disebut ibadah kecuali disertai tauhid, sebagaimana shalat tidak disebut shalat kecuali dengan bersuci.',
    tokens: [
      { gundul: 'اعلم', harakat: 'اعْلَمْ', root: 'ع-ل-م', wazan: 'اِفْعَلْ', pos: 'Fi’il Amr', irab: 'Mabni ‘ala sukun', meaning: 'Ketahuilah' },
      { gundul: 'أن', harakat: 'أَنَّ', root: '—', wazan: 'Harf Taukid', pos: 'Harf Nashab', irab: 'Menashabkan Isim & merafa’kan Khabar', meaning: 'bahwasanya' },
      { gundul: 'العبادة', harakat: 'الْعِبَادَةَ', root: 'ع-ب-د', wazan: 'فِعَالَة', pos: 'Mashdar', irab: 'Isim أَنَّ manshub (fathah)', meaning: 'ibadah' },
      { gundul: 'لا', harakat: 'لَا', root: '—', wazan: 'Harf Nafi', pos: 'Nafi', irab: 'Mabni ‘ala sukun (meniadakan fi’il)', meaning: 'tidak' },
      { gundul: 'تسمى', harakat: 'تُسَمَّى', root: 'س-م-و', wazan: 'تُفَعَّلُ', pos: 'Fi’il Mudhari’ Majhul', irab: 'Marfu’ (dhammah muqaddarah)', meaning: 'dinamakan / disebut' },
      { gundul: 'عبادة', harakat: 'عِبَادَةً', root: 'ع-ب-د', wazan: 'فِعَالَة', pos: 'Isim Nakirah', irab: 'Maf’ul bih ke-2 manshub (fathah)', meaning: 'sebagai ibadah' },
      { gundul: 'إلا', harakat: 'إِلَّا', root: '—', wazan: 'Adat Istitsna', pos: 'Hashr', irab: 'Pembatas', meaning: 'kecuali' },
      { gundul: 'مع', harakat: 'مَعَ', root: '—', wazan: 'Zharaf', pos: 'Zharaf Makan/Hal', irab: 'Manshub sebagai zharaf (Mudhaf)', meaning: 'bersama / disertai' },
      { gundul: 'التوحيد', harakat: 'التَّوْحِيدِ', root: 'و-ح-د', wazan: 'تَفْعِيل', pos: 'Mashdar (Mazid)', irab: 'Mudhaf ilaih majrur (kasrah)', meaning: 'tauhid' },
    ],
    multiTasykil: [
      { tokenIdx: 2, word: 'العبادة', correct: 'fathah', reason: 'Isim أَنَّ manshub' },
      { tokenIdx: 5, word: 'عبادة', correct: 'fathah', reason: 'Maf’ul bih ke-2 dari تُسَمَّى' },
      { tokenIdx: 8, word: 'التوحيد', correct: 'kasrah', reason: 'Mudhaf ilaih setelah مَعَ' },
    ],
    comprehension: {
      prompt: 'Apa kaidah penting yang dijelaskan teks kitab di atas?',
      options: [
        'Ibadah tidak dianggap sah sebagai ibadah kecuali jika disertai tauhid.',
        'Semua perbuatan baik otomatis bernilai tauhid tanpa perlu ibadah.',
        'Ibadah hanya wajib bagi orang yang sudah hafal empat kaidah.',
        'Tauhid adalah salah satu syarat sunnah dalam ibadah.',
      ],
      correctIndex: 0,
    },
  },
  {
    id: 'kitab-8',
    title: 'Bab I’rab (Matan Al-Ajurrumiyah)',
    source: 'Matan Al-Ajurrumiyah (Nahwu)',
    level: 'Level 3 • Nahwu',
    translation: 'I’rab adalah berubahnya akhir-akhir kata karena perbedaan amil yang masuk kepadanya, baik secara lafazh maupun perkiraan.',
    tokens: [
      { gundul: 'الإعراب', harakat: 'الْإِعْرَابُ', root: 'ع-ر-ب', wazan: 'إِفْعَال', pos: 'Mashdar (Mazid)', irab: 'Mubtada’ marfu’ (dhammah)', meaning: 'I’rab' },
      { gundul: 'هو', harakat: 'هُوَ', root: '—', wazan: 'Dhamir', pos: 'Dhamir Fashl', irab: 'Dhamir fashl pemisah Mubtada’ & Khabar', meaning: 'adalah' },
      { gundul: 'تغيير', harakat: 'تَغْيِيرُ', root: 'غ-ي-ر', wazan: 'تَفْعِيل', pos: 'Mashdar (Mazid)', irab: 'Khabar marfu’ (Mudhaf)', meaning: 'berubahnya' },
      { gundul: 'أواخر', harakat: 'أَوَاخِرِ', root: 'أ-خ-ر', wazan: 'فَوَاعِل', pos: 'Jamak Taksir', irab: 'Mudhaf ilaih majrur (kasrah)', meaning: 'akhir-akhir' },
      { gundul: 'الكلم', harakat: 'الْكَلِمِ', root: 'ك-ل-م', wazan: 'فَعِل', pos: 'Isim Jamak', irab: 'Mudhaf ilaih majrur (kasrah)', meaning: 'kata-kata' },
      { gundul: 'لاختلاف', harakat: 'لِاخْتِلَافِ', root: 'خ-ل-ف', wazan: 'اِفْتِعَال', pos: 'Jar + Mashdar', irab: 'Majrur karena لِـ (Mudhaf)', meaning: 'karena perbedaan' },
      { gundul: 'العوامل', harakat: 'الْعَوَامِلِ', root: 'ع-م-ل', wazan: 'فَوَاعِل', pos: 'Jamak Taksir', irab: 'Mudhaf ilaih majrur (kasrah)', meaning: 'amil-amil' },
      { gundul: 'الداخلة', harakat: 'الدَّاخِلَةِ', root: 'د-خ-ل', wazan: 'فَاعِلَة', pos: 'Isim Fa’il', irab: 'Na’at dari الْعَوَامِلِ (kasrah)', meaning: 'yang masuk' },
      { gundul: 'عليها', harakat: 'عَلَيْهَا', root: '—', wazan: 'Harf + Dhomir', pos: 'Jar + Majrur', irab: 'Kembali ke الْكَلِمِ', meaning: 'kepadanya' },
    ],
    multiTasykil: [
      { tokenIdx: 0, word: 'الإعراب', correct: 'dhammah', reason: 'Mubtada’ marfu’' },
      { tokenIdx: 4, word: 'الكلم', correct: 'kasrah', reason: 'Mudhaf ilaih dari أَوَاخِرِ' },
      { tokenIdx: 7, word: 'الداخلة', correct: 'kasrah', reason: 'Na’at mengikuti الْعَوَامِلِ yang majrur' },
    ],
    comprehension: {
      prompt: 'Apa definisi I’rab menurut matan Al-Ajurrumiyah di atas?',
      options: [
        'Berubahnya akhir kata karena perbedaan amil yang masuk kepadanya.',
        'Tetapnya harakat akhir kata meskipun dimasuki berbagai amil.',
        'Ilmu tentang perubahan bentuk asal kata sebelum masuk kalimat.',
        'Cara membaca huruf hijaiah di awal kalimat bahasa Arab.',
      ],
      correctIndex: 0,
    },
  },
];

// ==================== 4B. TAHAP 5 LAB: TA'BIRAT KITAB, CLOZE LOGIKA, DHAMIR & TARKIB BLOK ====================
export const TABIRAT_GROUPS = [
  {
    category: 'Definisi & Penjelasan',
    items: [
      { id: 'tb-1', ar: 'أَيْ', harakat: 'أَيْ', meaning: 'Yakni / maksudnya', note: 'Dipakai pensyarah untuk menafsirkan kata yang baru disebut.', exampleGundul: 'الطهور أي الماء المطهر', exampleHarakat: 'الطَّهُورُ أَيْ الْمَاءُ الْمُطَهِّرُ', exampleId: 'Thahur, yakni air yang menyucikan.' },
      { id: 'tb-2', ar: 'المراد به', harakat: 'الْمُرَادُ بِهِ', meaning: 'Yang dimaksud dengannya', note: 'Isim Maf’ul dari أَرَادَ; menjelaskan maksud istilah.', exampleGundul: 'والمراد به إخلاص النية لله', exampleHarakat: 'وَالْمُرَادُ بِهِ إِخْلَاصُ النِّيَّةِ لِلَّهِ', exampleId: 'Dan yang dimaksud dengannya adalah mengikhlaskan niat karena Allah.' },
      { id: 'tb-3', ar: 'اعلم أن', harakat: 'اعْلَمْ أَنَّ', meaning: 'Ketahuilah bahwasanya', note: 'Pembuka paragraf penting agar pembaca fokus pada kaidah inti.', exampleGundul: 'اعلم أن العلم قبل القول والعمل', exampleHarakat: 'اعْلَمْ أَنَّ الْعِلْمَ قَبْلَ الْقَوْلِ وَالْعَمَلِ', exampleId: 'Ketahuilah bahwa ilmu itu sebelum ucapan dan perbuatan.' },
      { id: 'tb-4', ar: 'والمعنى', harakat: 'وَالْمَعْنَى', meaning: 'Dan maknanya adalah', note: 'Mengawali penjelasan makna global suatu hadits atau ayat.', exampleGundul: 'والمعنى أن المؤمن يصدق في قوله', exampleHarakat: 'وَالْمَعْنَى أَنَّ الْمُؤْمِنَ يَصْدُقُ فِي قَوْلِهِ', exampleId: 'Dan maknanya bahwa seorang mukmin jujur dalam ucapannya.' },
    ],
  },
  {
    category: 'Syarat & Pengecualian',
    items: [
      { id: 'tb-5', ar: 'بشرط أن', harakat: 'بِشَرْطِ أَنْ', meaning: 'Dengan syarat bahwa…', note: 'Menjelaskan syarat sah atau berlakunya suatu hukum.', exampleGundul: 'يجوز المسح بشرط أن يلبسهما على طهارة', exampleHarakat: 'يَجُوزُ الْمَسْحُ بِشَرْطِ أَنْ يَلْبَسَهُمَا عَلَى طَهَارَةٍ', exampleId: 'Boleh mengusap khuf dengan syarat memakainya dalam keadaan suci.' },
      { id: 'tb-6', ar: 'ما لم', harakat: 'مَا لَمْ', meaning: 'Selama tidak / selama belum', note: 'مَا mashdariyah + لَمْ (menjazmkan fi’il mudhari’ setelahnya).', exampleGundul: 'الماء طهور ما لم يتغير لونه', exampleHarakat: 'الْمَاءُ طَهُورٌ مَا لَمْ يَتَغَيَّرْ لَوْنُهُ', exampleId: 'Air tetap suci menyucikan selama tidak berubah warnanya.' },
      { id: 'tb-7', ar: 'إلا إذا', harakat: 'إِلَّا إِذَا', meaning: 'Kecuali apabila', note: 'Menyebutkan pengecualian kondisi tertentu.', exampleGundul: 'لا يجوز البيع إلا إذا تراضيا', exampleHarakat: 'لَا يَجُوزُ الْبَيْعُ إِلَّا إِذَا تَرَاضَيَا', exampleId: 'Jual beli tidak boleh kecuali apabila keduanya saling ridha.' },
      { id: 'tb-8', ar: 'سواء ... أم', harakat: 'سَوَاءٌ ... أَمْ', meaning: 'Sama saja apakah… atau…', note: 'Menyamakan hukum dua kondisi yang disebutkan.', exampleGundul: 'سواء أكان مسافرا أم مقيما', exampleHarakat: 'سَوَاءٌ أَكَانَ مُسَافِرًا أَمْ مُقِيمًا', exampleId: 'Sama saja apakah ia sedang safar ataupun mukim.' },
    ],
  },
  {
    category: 'Sebab, Akibat & Kontras',
    items: [
      { id: 'tb-9', ar: 'لأن', harakat: 'لِأَنَّ', meaning: 'Karena sesungguhnya', note: 'Memberikan alasan/dalil (menashabkan Isim setelahnya).', exampleGundul: 'يجب الصدق لأن الكذب يهدي إلى الفجور', exampleHarakat: 'يَجِبُ الصِّدْقُ لِأَنَّ الْكَذِبَ يَهْدِي إِلَى الْفُجُورِ', exampleId: 'Wajib jujur karena dusta menuntun kepada keburukan.' },
      { id: 'tb-10', ar: 'وإن كان', harakat: 'وَإِنْ كَانَ', meaning: 'Meskipun / sekalipun', note: 'Menunjukkan konsesi ("walaupun demikian…").', exampleGundul: 'اطلب العلم وإن كان قليلا في البداية', exampleHarakat: 'اطْلُبِ الْعِلْمَ وَإِنْ كَانَ قَلِيلًا فِي الْبِدَايَةِ', exampleId: 'Tuntutlah ilmu meskipun sedikit pada awalnya.' },
      { id: 'tb-11', ar: 'لا سيما', harakat: 'لَا سِيَّمَا', meaning: 'Terlebih lagi / khususnya', note: 'Menekankan hal yang paling utama dari kelompoknya.', exampleGundul: 'أكرم الضيف لا سيما الجار', exampleHarakat: 'أَكْرِمْ الضَّيْفَ لَا سِيَّمَا الْجَارَ', exampleId: 'Muliakanlah tamu, terlebih lagi tetangga.' },
      { id: 'tb-12', ar: 'وبناء على ذلك', harakat: 'وَبِنَاءً عَلَى ذَلِكَ', meaning: 'Berdasarkan hal tersebut', note: 'Menarik kesimpulan hukum dari kaidah sebelumnya.', exampleGundul: 'وبناء على ذلك لا تصح الصلاة بغير وضوء', exampleHarakat: 'وَبِنَاءً عَلَى ذَلِكَ لَا تَصِحُّ الصَّلَاةُ بِغَيْرِ وُضُوءٍ', exampleId: 'Berdasarkan hal itu, shalat tidak sah tanpa wudhu.' },
    ],
  },
  {
    category: 'Tarjih & Kesimpulan',
    items: [
      { id: 'tb-13', ar: 'خلافا لـ', harakat: 'خِلَافًا لِـ', meaning: 'Berbeda dengan pendapat…', note: 'Sering muncul dalam kitab fikih perbandingan mazhab.', exampleGundul: 'الصلاة واجبة خلافا لمن أنكرها', exampleHarakat: 'الصَّلَاةُ وَاجِبَةٌ خِلَافًا لِمَنْ أَنْكَرَهَا', exampleId: 'Shalat itu wajib, berbeda dengan orang yang mengingkarinya.' },
      { id: 'tb-14', ar: 'والراجح', harakat: 'وَالرَّاجِحُ', meaning: 'Dan pendapat yang lebih kuat', note: 'Menunjukkan pilihan tarjih penulis kitab.', exampleGundul: 'والراجح أن النية محلها القلب', exampleHarakat: 'وَالرَّاجِحُ أَنَّ النِّيَّةَ مَحَلُّهَا الْقَلْبُ', exampleId: 'Dan pendapat yang paling kuat adalah niat tempatnya di hati.' },
      { id: 'tb-15', ar: 'على الصحيح', harakat: 'عَلَى الصَّحِيحِ', meaning: 'Menurut pendapat yang shahih/kuat', note: 'Penegasan pendapat muktamad dalam mazhab.', exampleGundul: 'الوتر سنة مؤكدة على الصحيح', exampleHarakat: 'الْوِتْرُ سُنَّةٌ مُؤَكَّدَةٌ عَلَى الصَّحِيحِ', exampleId: 'Shalat witir adalah sunnah muakkadah menurut pendapat yang shahih.' },
      { id: 'tb-16', ar: 'والحاصل', harakat: 'وَالْحَاصِلُ', meaning: 'Kesimpulannya / intinya', note: 'Merangkum pembahasan panjang di akhir fashl.', exampleGundul: 'والحاصل أن التقوى أساس السعادة', exampleHarakat: 'وَالْحَاصِلُ أَنَّ التَّقْوَى أَسَاسُ السَّعَادَةِ', exampleId: 'Kesimpulannya bahwa ketakwaan adalah dasar kebahagiaan.' },
    ],
  },
];

export const CLOZE_LOGIC_DRILLS = [
  {
    id: 'cl-1',
    promptGundul: 'الماء القليل طهور ___ لم يتغير لونه أو طعمه',
    options: ['ما', 'لا سيما', 'لأن', 'خلافا'],
    correct: 'ما',
    harakatFull: 'الْمَاءُ الْقَلِيلُ طَهُورٌ مَا لَمْ يَتَغَيَّرْ لَوْنُهُ أَوْ طَعْمُهُ',
    translation: 'Air yang sedikit tetap suci menyucikan selama tidak berubah warna atau rasanya.',
    explanation: 'مَا لَمْ artinya "selama belum / selama tidak", cocok dengan fi’il majzum لَمْ يَتَغَيَّرْ.',
  },
  {
    id: 'cl-2',
    promptGundul: 'يجب على الطالب حفظ الوقت ___ في أيام الشباب',
    options: ['خلافا لـ', 'لا سيما', 'بشرط أن', 'إلا إذا'],
    correct: 'لا سيما',
    harakatFull: 'يَجِبُ عَلَى الطَّالِبِ حِفْظُ الْوَقْتِ لَا سِيَّمَا فِي أَيَّامِ الشَّبَابِ',
    translation: 'Wajib bagi penuntut ilmu menjaga waktu, terlebih lagi di masa muda.',
    explanation: 'لَا سِيَّمَا dipakai untuk menekankan bagian yang paling utama ("terlebih lagi").',
  },
  {
    id: 'cl-3',
    promptGundul: 'تصح العبادة ___ تكون خالصة لوجه الله',
    options: ['بشرط أن', 'والحاصل', 'خلافا لـ', 'وإن كان'],
    correct: 'بشرط أن',
    harakatFull: 'تَصِحُّ الْعِبَادَةُ بِشَرْطِ أَنْ تَكُونَ خَالِصَةً لِوَجْهِ اللَّهِ',
    translation: 'Ibadah sah dengan syarat ikhlas mengharap wajah Allah.',
    explanation: 'بِشَرْطِ أَنْ diikuti fi’il mudhari’ manshub (تَكُونَ) untuk menyatakan syarat sah.',
  },
  {
    id: 'cl-4',
    promptGundul: '___ أن طلب العلم فريضة على كل مسلم ومسلمة',
    options: ['اعلم', 'إلا إذا', 'ما لم', 'لا سيما'],
    correct: 'اعلم',
    harakatFull: 'اعْلَمْ أَنَّ طَلَبَ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ وَمُسْلِمَةٍ',
    translation: 'Ketahuilah bahwa menuntut ilmu wajib atas setiap muslim dan muslimah.',
    explanation: 'اعْلَمْ أَنَّ adalah pembuka baku kitab ulama untuk menegaskan kaidah penting.',
  },
  {
    id: 'cl-5',
    promptGundul: 'لا ينجح الكسول ___ ذكيا',
    options: ['وإن كان', 'أَيْ', 'والحاصل', 'بشرط أن'],
    correct: 'وإن كان',
    harakatFull: 'لَا يَنْجَحُ الْكَسُولُ وَإِنْ كَانَ ذَكِيًّا',
    translation: 'Orang pemalas tidak akan berhasil meskipun ia cerdas.',
    explanation: 'وَإِنْ كَانَ + khabar manshub (ذَكِيًّا) bermakna konsesi ("meskipun").',
  },
];

export const DHAMIR_DRILLS = [
  {
    id: 'dh-1',
    sentenceGundul: 'قال النبي ﷺ: المسلم أخو المسلم لا يظلمه',
    highlightedDhamir: 'ـهُ (pada يظلمه)',
    question: 'Kepada kata mana dhamir "ـهُ" pada kata يَظْلِمُهُ kembali?',
    options: ['النبي ﷺ', 'المسلم (yang pertama)', 'أخو المسلم (saudaranya sesama muslim)', 'الظلم'],
    correctIndex: 2,
    explanation: 'Artinya: "Seorang muslim adalah saudara muslim lainnya, ia tidak menzaliminya (saudaranya tersebut)".',
  },
  {
    id: 'dh-2',
    sentenceGundul: 'النية محلها القلب ولا يصح العمل إلا بها',
    highlightedDhamir: 'هَا (pada بها)',
    question: 'Dhamir "هَا" pada kata إِلَّا بِهَا merujuk kepada:',
    options: ['القلب (hati)', 'النية (niat)', 'العمل (amal)', 'الصحة'],
    correctIndex: 1,
    explanation: 'Karena النِّيَّةُ adalah kata muannats (perempuan) dan konteksnya "amal tidak sah kecuali dengan niat tersebut (بِهَا)".',
  },
  {
    id: 'dh-3',
    sentenceGundul: 'من سلك طريقا يلتمس فيه علما سهل الله له به طريقا إلى الجنة',
    highlightedDhamir: 'ـهُ (pada بِهِ)',
    question: 'Pada ungkapan سَهَّلَ اللَّهُ لَهُ بِهِ, kata ganti "بِهِ" kembali kepada:',
    options: ['الطريق (jalan) atau العلم (ilmu yang dicari)', 'الجنة (surga)', 'الله (Allah)', 'النفس'],
    correctIndex: 0,
    explanation: '"Allah mudahkan baginya (مَنْ) dengan sebab menuntut ilmu/jalan tersebut (بِهِ) jalan menuju surga."',
  },
  {
    id: 'dh-4',
    sentenceGundul: 'العاملات في المدرسة يحترمن طالباتهن',
    highlightedDhamir: 'هُنَّ (pada طالباتهن)',
    question: 'Mengapa kata akhirnya memakai dhamir هُنَّ?',
    options: ['Kembali ke العاملات (jamak muannats)', 'Kembali ke المدرسة (mufrad)', 'Kembali ke الطلاب (mudzakkar)', 'Dhamir orang pertama'],
    correctIndex: 0,
    explanation: 'الْعَامِلَاتُ adalah jamak muannats salim (para pekerja wanita), sehingga kata gantinya هُنَّ.',
  },
];

export const TARKIB_BLOCKS = [
  {
    id: 'tbk-1',
    title: 'Kalimat Syarat Panjang (Hadits Jibril)',
    blocks: [
      { role: 'Syarat', color: 'amber', gundul: 'من حسن إسلام المرء', harakat: 'مِنْ حُسْنِ إِسْلَامِ الْمَرْءِ', id: 'Termasuk tanda baiknya keislaman seseorang (Khabar Muqaddam)' },
      { role: 'Inti (Mubtada’)', color: 'emerald', gundul: 'تركه', harakat: 'تَرْكُهُ', id: 'adalah meninggalkan sesuatu (Mubtada’ Muakhkhar)' },
      { role: 'Anak Kalimat (Shilah)', color: 'sky', gundul: 'ما لا يعنيه', harakat: 'مَا لَا يَعْنِيهِ', id: 'yang tidak bermanfaat baginya' },
    ],
  },
  {
    id: 'tbk-2',
    title: 'Kalimat Fikih Bertingkat (Syarat Sah)',
    blocks: [
      { role: 'Inti Hukum', color: 'emerald', gundul: 'تجب الصلاة على كل مسلم', harakat: 'تَجِبُ الصَّلَاةُ عَلَى كُلِّ مُسْلِمٍ', id: 'Shalat wajib atas setiap muslim (Fi’il + Fa’il + Jar Majrur)' },
      { role: 'Keterangan Sifat', color: 'sky', gundul: 'بالغ عاقل طاهر', harakat: 'بَالِغٍ عَاقِلٍ طَاهِرٍ', id: 'yang baligh, berakal, dan suci (Na’at bertingkat)' },
      { role: 'Pengecualian', color: 'rose', gundul: 'إلا الحائض والنفساء', harakat: 'إِلَّا الْحَائِضَ وَالنُّفَسَاءَ', id: 'kecuali wanita haid dan nifas (Mustatsna manshub)' },
    ],
  },
  {
    id: 'tbk-3',
    title: 'Kalimat Definisi Kitab (Sebab & Penegasan)',
    blocks: [
      { role: 'Pembuka', color: 'amber', gundul: 'اعلم أن العلم', harakat: 'اعْلَمْ أَنَّ الْعِلْمَ', id: 'Ketahuilah bahwasanya ilmu (Amr + Isim Anna)' },
      { role: 'Inti (Khabar Anna)', color: 'emerald', gundul: 'نور يقذفه الله في القلب', harakat: 'نُورٌ يَقْذِفُهُ اللَّهُ فِي الْقَلْبِ', id: 'adalah cahaya yang Allah tanamkan di hati' },
      { role: 'Alasan (Sebab)', color: 'purple', gundul: 'لأنه يهدي صاحبه إلى الحق', harakat: 'لِأَنَّهُ يَهْدِي صَاحِبَهُ إِلَى الْحَقِّ', id: 'karena ia menuntun pemiliknya menuju kebenaran' },
    ],
  },
];

// ==================== 5. DRILL SHARAF ("1 AKAR BANYAK ARTI") ====================
export const SHARAF_ROOTS = [
  {
    id: 'root-ilm',
    root: 'ع - ل - م',
    coreMeaning: 'Tahu / Pengetahuan',
    derivatives: [
      { form: 'عَلِمَ', wazan: 'فَعِلَ', type: 'Fi’il Madhi', meaning: 'Mengetahui' },
      { form: 'عَلَّمَ', wazan: 'فَعَّلَ', type: 'Fi’il Mazid', meaning: 'Mengajarkan' },
      { form: 'تَعَلَّمَ', wazan: 'تَفَعَّلَ', type: 'Fi’il Mazid', meaning: 'Belajar' },
      { form: 'عَالِمٌ', wazan: 'فَاعِلٌ', type: 'Isim Fa’il', meaning: 'Orang yang berilmu (ulama)' },
      { form: 'مَعْلُومٌ', wazan: 'مَفْعُولٌ', type: 'Isim Maf’ul', meaning: 'Sesuatu yang diketahui' },
      { form: 'مُعَلِّمٌ', wazan: 'مُفَعِّلٌ', type: 'Isim Fa’il (Mazid)', meaning: 'Pengajar / guru' },
    ],
  },
  {
    id: 'root-ktb',
    root: 'ك - ت - ب',
    coreMeaning: 'Tulis / Catatan',
    derivatives: [
      { form: 'كَتَبَ', wazan: 'فَعَلَ', type: 'Fi’il Madhi', meaning: 'Menulis' },
      { form: 'كِتَابٌ', wazan: 'فِعَالٌ', type: 'Isim / Mashdar', meaning: 'Kitab / buku' },
      { form: 'كَاتِبٌ', wazan: 'فَاعِلٌ', type: 'Isim Fa’il', meaning: 'Penulis' },
      { form: 'مَكْتُوبٌ', wazan: 'مَفْعُولٌ', type: 'Isim Maf’ul', meaning: 'Yang tertulis / ditetapkan' },
      { form: 'مَكْتَبَةٌ', wazan: 'مَفْعَلَةٌ', type: 'Isim Makan', meaning: 'Perpustakaan' },
      { form: 'كَاتَبَ', wazan: 'فَاعَلَ', type: 'Fi’il Mazid', meaning: 'Saling berkirim surat' },
    ],
  },
  {
    id: 'root-fth',
    root: 'ف - ت - ح',
    coreMeaning: 'Buka / Pembukaan',
    derivatives: [
      { form: 'فَتَحَ', wazan: 'فَعَلَ', type: 'Fi’il Madhi', meaning: 'Membuka' },
      { form: 'فَاتِحٌ', wazan: 'فَاعِلٌ', type: 'Isim Fa’il', meaning: 'Pembuka / penakluk' },
      { form: 'مَفْتُوحٌ', wazan: 'مَفْعُولٌ', type: 'Isim Maf’ul', meaning: 'Yang terbuka' },
      { form: 'مِفْتَاحٌ', wazan: 'مِفْعَالٌ', type: 'Isim Alat', meaning: 'Kunci (alat membuka)' },
      { form: 'اِفْتَتَحَ', wazan: 'اِفْتَعَلَ', type: 'Fi’il Mazid', meaning: 'Merasmikan / memulai pembukaan' },
    ],
  },
  {
    id: 'root-gfr',
    root: 'غ - ف - ر',
    coreMeaning: 'Ampun / Penutupan dosa',
    derivatives: [
      { form: 'غَفَرَ', wazan: 'فَعَلَ', type: 'Fi’il Madhi', meaning: 'Mengampuni' },
      { form: 'غَافِرٌ', wazan: 'فَاعِلٌ', type: 'Isim Fa’il', meaning: 'Yang mengampuni' },
      { form: 'غَفُورٌ', wazan: 'فَعُولٌ', type: 'Shighah Mubalaghah', meaning: 'Maha Pengampun' },
      { form: 'مَغْفِرَةٌ', wazan: 'مَفْعِلَةٌ', type: 'Mashdar', meaning: 'Ampunan' },
      { form: 'اِسْتَغْفَرَ', wazan: 'اِسْتَفْعَلَ', type: 'Fi’il Mazid', meaning: 'Memohon ampun' },
      { form: 'مُسْتَغْفِرٌ', wazan: 'مُسْتَفْعِلٌ', type: 'Isim Fa’il (Mazid)', meaning: 'Orang yang memohon ampun' },
    ],
  },
];

// ==================== 6. EVALUASI UJIAN PENEMPATAN & AUTO-SKIP ====================
export function evaluatePlacement(answersById = {}) {
  const pillarStats = {};
  for (const p of PILLARS) {
    const qs = PLACEMENT_QUESTIONS.filter((q) => q.pillar === p.id);
    const correct = qs.filter((q) => answersById[q.id] === q.correctIndex).length;
    const pct = qs.length ? Math.round((correct / qs.length) * 100) : 0;
    pillarStats[p.id] = { correct, total: qs.length, pct };
  }

  const totalCorrect = Object.values(pillarStats).reduce((a, s) => a + s.correct, 0);
  const totalQuestions = PLACEMENT_QUESTIONS.length;
  const overallPct = Math.round((totalCorrect / totalQuestions) * 100);

  let level = {
    id: 'tamhidi',
    title: 'Tamhidi (Pemantapan Dasar)',
    desc: 'Mulai dari Tahap 1 untuk memperkuat insting I’rab dasar sebelum masuk ke teks kitab.',
  };
  if (overallPct >= 85) {
    level = {
      id: 'mutaqaddim',
      title: 'Mutaqaddim (Kitab Gundul Mandiri)',
      desc: 'Bekal Nahwu & Sharaf Anda sudah kuat! Langsung fokus ke Tasykil, Bedah Kitab Gundul, dan pengayaan kosakata klasik.',
    };
  } else if (overallPct >= 65) {
    level = {
      id: 'mutawassith',
      title: 'Mutawassith (Baca Kitab Terbimbing)',
      desc: 'Dasar sudah bagus. Materi dasar dilewati otomatis agar Anda langsung mengasah Amil, Sharaf Mazid, dan Tasykil.',
    };
  } else if (overallPct >= 40) {
    level = {
      id: 'idad',
      title: 'I’dad (Menengah Awal)',
      desc: 'Kosa kata sudah membantu, sekarang perkuat struktur Idhafah, Na’at, dan wazan Sharaf secara sistematis.',
    };
  }

  // Auto-master modul yang pilarnya >= 80% pada ujian awal
  const masteredModuleIds = [];
  CURRICULUM_MODULES.forEach((mod) => {
    const pStat = pillarStats[mod.pillar];
    if (pStat && pStat.pct >= 80 && mod.order <= 4) {
      masteredModuleIds.push(mod.id);
    }
  });

  // Rekomendasi modul start pertama yang belum mastered
  const startModule =
    CURRICULUM_MODULES.find((m) => !masteredModuleIds.includes(m.id)) ||
    CURRICULUM_MODULES[CURRICULUM_MODULES.length - 1];

  // Pilar terlemah untuk fokus latihan
  const weakestPillar = [...PILLARS].sort(
    (a, b) => (pillarStats[a.id]?.pct || 0) - (pillarStats[b.id]?.pct || 0)
  )[0];

  return {
    totalCorrect,
    totalQuestions,
    overallPct,
    pillarStats,
    level,
    masteredModuleIds,
    startModuleId: startModule.id,
    weakestPillarId: weakestPillar.id,
    completedAt: Date.now(),
  };
}

export function generateSharafQuiz(count = 6) {
  const pool = [];
  SHARAF_ROOTS.forEach((r) => {
    r.derivatives.forEach((d) => {
      pool.push({ root: r.root, coreMeaning: r.coreMeaning, ...d });
    });
  });

  const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(count, pool.length));
  return shuffled.map((item, idx) => {
    const distractors = pool
      .filter((x) => x.meaning !== item.meaning)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((x) => x.meaning);
    const options = [item.meaning, ...distractors].sort(() => Math.random() - 0.5);
    return {
      uid: `sh-${idx}-${item.form}`,
      word: item.form,
      root: item.root,
      wazan: item.wazan,
      type: item.type,
      options,
      correctAnswer: item.meaning,
    };
  });
}

// ==================== 7. PROGRESS & SRS LOCALSTORAGE ====================
const DEFAULT_PROGRESS = {
  placementResult: null,
  completedModuleIds: [],
  srsCards: [
    { id: 'srs-1', ar: 'يَجِبُ', meaning: 'Wajib / harus', note: 'Fi’il mudhari’ dari وَجَبَ', intervalDays: 1, nextReviewAt: 0 },
    { id: 'srs-2', ar: 'يَنْبَغِي', meaning: 'Sepatutnya / hendaknya', note: 'Sering dipakai dalam bab adab', intervalDays: 1, nextReviewAt: 0 },
    { id: 'srs-3', ar: 'الْمُرَادُ بِهِ', meaning: 'Yang dimaksud dengannya', note: 'Isim Maf’ul dari أَرَادَ', intervalDays: 1, nextReviewAt: 0 },
    { id: 'srs-4', ar: 'بِشَرْطِ أَنْ', meaning: 'Dengan syarat bahwa', note: 'Penjelas syarat sah amalan', intervalDays: 1, nextReviewAt: 0 },
  ],
  tasykilSolvedIds: [],
  kitabReadIds: [],
  tabiratMasteredIds: [],
  clozeSolvedIds: [],
  dhamirSolvedIds: [],
  kitabQuizSolvedIds: [],
  streakDays: 0,
  lastPracticeDate: '',
  dailyCountToday: 0,
};

export function normalizeArabicProgress(parsed) {
  if (!parsed || typeof parsed !== 'object') return DEFAULT_PROGRESS;
  return {
    ...DEFAULT_PROGRESS,
    ...parsed,
    completedModuleIds: Array.isArray(parsed.completedModuleIds) ? parsed.completedModuleIds : [],
    srsCards: Array.isArray(parsed.srsCards) && parsed.srsCards.length ? parsed.srsCards : DEFAULT_PROGRESS.srsCards,
    tasykilSolvedIds: Array.isArray(parsed.tasykilSolvedIds) ? parsed.tasykilSolvedIds : [],
    kitabReadIds: Array.isArray(parsed.kitabReadIds) ? parsed.kitabReadIds : [],
    tabiratMasteredIds: Array.isArray(parsed.tabiratMasteredIds) ? parsed.tabiratMasteredIds : [],
    clozeSolvedIds: Array.isArray(parsed.clozeSolvedIds) ? parsed.clozeSolvedIds : [],
    dhamirSolvedIds: Array.isArray(parsed.dhamirSolvedIds) ? parsed.dhamirSolvedIds : [],
    kitabQuizSolvedIds: Array.isArray(parsed.kitabQuizSolvedIds) ? parsed.kitabQuizSolvedIds : [],
    streakDays: Number(parsed.streakDays) || 0,
    lastPracticeDate: String(parsed.lastPracticeDate || ''),
    dailyCountToday: Number(parsed.dailyCountToday) || 0,
  };
}

export function recordDailyActivity(progress, todayStr = new Date().toISOString().slice(0, 10)) {
  const p = normalizeArabicProgress(progress);
  if (p.lastPracticeDate === todayStr) {
    return { ...p, dailyCountToday: (p.dailyCountToday || 0) + 1 };
  }
  const yesterday = new Date(new Date(todayStr + 'T00:00:00Z').getTime() - 86400000).toISOString().slice(0, 10);
  const nextStreak = p.lastPracticeDate === yesterday ? (p.streakDays || 0) + 1 : 1;
  return {
    ...p,
    streakDays: nextStreak,
    lastPracticeDate: todayStr,
    dailyCountToday: 1,
  };
}

export function loadArabicProgress() {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    return normalizeArabicProgress(JSON.parse(raw));
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveArabicProgress(next) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export async function fetchArabicProgressFromServer() {
  try {
    const res = await fetch('/api/arabic-progress', { credentials: 'same-origin' });
    const text = await res.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch {
      return { success: false, status: res.status, error: 'Respons server tidak valid.' };
    }
    return { ...data, status: res.status };
  } catch (err) {
    return { success: false, status: 0, error: String(err) };
  }
}

export async function saveArabicProgressToServer(progress) {
  try {
    const res = await fetch('/api/arabic-progress', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ progress }),
    });
    const text = await res.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch {
      return { success: false, status: res.status, error: 'Respons server tidak valid.' };
    }
    return { ...data, status: res.status };
  } catch (err) {
    return { success: false, status: 0, error: String(err) };
  }
}

export function computeMasterySummary(progress) {
  const p = normalizeArabicProgress(progress);
  const masteredModules = new Set([
    ...(p.placementResult?.masteredModuleIds || []),
    ...(p.completedModuleIds || []),
  ]);
  const totalModules = CURRICULUM_MODULES.length;
  const modulesDone = masteredModules.size;
  const totalTasykil = TASYKIL_DRILLS.length;
  const tasykilDone = p.tasykilSolvedIds.length;
  const totalKitab = KITAB_TEXTS.length;
  const kitabDone = new Set([...p.kitabReadIds, ...p.kitabQuizSolvedIds]).size;
  const stage5Done = p.clozeSolvedIds.length + p.dhamirSolvedIds.length;
  const stage5Total = CLOZE_LOGIC_DRILLS.length + DHAMIR_DRILLS.length;

  const totalUnits = totalModules + totalTasykil + totalKitab + stage5Total;
  const doneUnits = modulesDone + tasykilDone + kitabDone + stage5Done;
  const overallMasteryPct = totalUnits ? Math.round((doneUnits / totalUnits) * 100) : 0;

  const nextMod =
    CURRICULUM_MODULES.find((m) => !masteredModules.has(m.id)) ||
    CURRICULUM_MODULES[CURRICULUM_MODULES.length - 1];

  return {
    modulesDone,
    totalModules,
    tasykilDone,
    totalTasykil,
    kitabDone,
    totalKitab,
    stage5Done,
    stage5Total,
    srsCount: p.srsCards.length,
    streakDays: p.streakDays || 0,
    dailyCountToday: p.dailyCountToday || 0,
    overallMasteryPct,
    currentStageTitle: nextMod.title,
  };
}

export function speakArabicText(text) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const arVoice = voices.find((v) => String(v.lang || '').toLowerCase().startsWith('ar'));
    if (arVoice) {
      utter.voice = arVoice;
      utter.lang = arVoice.lang;
    } else {
      utter.lang = 'ar-SA';
    }
    utter.rate = 0.82;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore
  }
}
