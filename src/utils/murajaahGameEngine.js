import juz30Data from '../data/juz30.json' with { type: 'json' };

export const JUZ30_SURAHS = juz30Data.surahs;

// Ejaan nama surah ramah pembaca Indonesia (TK & SD)
export const SURAH_NAME_ID = {
  78: "An-Naba'",
  79: "An-Nazi'at",
  80: "'Abasa",
  81: "At-Takwir",
  82: "Al-Infitar",
  83: "Al-Mutaffifin",
  84: "Al-Insyiqaq",
  85: "Al-Buruj",
  86: "At-Tariq",
  87: "Al-A'la",
  88: "Al-Ghasyiyah",
  89: "Al-Fajr",
  90: "Al-Balad",
  91: "Asy-Syams",
  92: "Al-Lail",
  93: "Ad-Dhuha",
  94: "Asy-Syarh",
  95: "At-Tin",
  96: "Al-'Alaq",
  97: "Al-Qadr",
  98: "Al-Bayyinah",
  99: "Az-Zalzalah",
  100: "Al-'Adiyat",
  101: "Al-Qari'ah",
  102: "At-Takatsur",
  103: "Al-'Asr",
  104: "Al-Humazah",
  105: "Al-Fil",
  106: "Quraisy",
  107: "Al-Ma'un",
  108: "Al-Kautsar",
  109: "Al-Kafirun",
  110: "An-Nasr",
  111: "Al-Lahab",
  112: "Al-Ikhlas",
  113: "Al-Falaq",
  114: "An-Nas",
};

export function getSurahDisplayName(surah) {
  if (!surah) return '';
  return SURAH_NAME_ID[surah.number] || surah.nameLatin;
}

export const RECITERS = [
  {
    id: 'Husary_128kbps',
    name: 'Syaikh Al-Husary',
    desc: 'Tartil perlahan & jelas (disarankan untuk TK–SD)',
  },
  {
    id: 'Alafasy_128kbps',
    name: 'Syaikh Mishary Alafasy',
    desc: 'Merdunya jelas & mudah diikuti',
  },
  {
    id: 'Minshawy_Murattal_128kbps',
    name: 'Syaikh Al-Minshawi',
    desc: 'Klasik murottal dengan makhraj tegas',
  },
];

export const LEVEL_PACKS = [
  {
    id: 'level-1',
    title: 'Level 1: Pemula (TK & SD 1)',
    subtitle: 'Quraisy s.d. An-Nas (9 Surah Pendek)',
    range: [106, 114],
    choiceCount: 3,
    puzzleSize: 3,
    badge: 'Ramah TK',
  },
  {
    id: 'level-2',
    title: 'Level 2: Penguat (SD 1–2)',
    subtitle: 'Asy-Syarh s.d. Al-Fil (12 Surah)',
    range: [94, 105],
    choiceCount: 4,
    puzzleSize: 3,
    badge: 'SD 1–2',
  },
  {
    id: 'level-3',
    title: 'Level 3: Mahir (SD 2–3)',
    subtitle: 'At-Tariq s.d. Ad-Dhuha (8 Surah)',
    range: [86, 93],
    choiceCount: 4,
    puzzleSize: 4,
    badge: 'SD 2–3',
  },
  {
    id: 'level-4',
    title: 'Level 4: Hafidz Juz 30',
    subtitle: "An-Naba' s.d. Al-Buruj (8 Surah Panjang)",
    range: [78, 85],
    choiceCount: 4,
    puzzleSize: 4,
    badge: 'Tantangan',
  },
];

export const GAME_MODES = [
  {
    id: 'sambung',
    slug: 'sambung',
    title: 'Sambung Ayat',
    desc: 'Dengarkan atau baca 1 ayat, lalu pilih kelanjutan ayat berikutnya.',
    badge: 'Hafalan Aktif',
  },
  {
    id: 'tebak_surah',
    slug: 'tebak-surah',
    title: 'Tebak Surah',
    desc: 'Tebak nama surah dari potongan ayat dan audio murottal yang diputar.',
    badge: 'Peta Juz 30',
  },
  {
    id: 'susun_ayat',
    slug: 'susun-ayat',
    title: 'Puzzle Susun Ayat',
    desc: 'Urutkan 3–4 ayat yang teracak hingga tersusun rapi sesuai mushaf.',
    badge: 'Urutan Ayat',
  },
  {
    id: 'lengkapi_kata',
    slug: 'lengkapi-kata',
    title: 'Lengkapi Kata Ayat',
    desc: 'Temukan kata yang hilang di awal, tengah, atau akhir ayat.',
    badge: 'Ketelitian',
  },
  {
    id: 'dengar_surah',
    slug: 'dengar-surah',
    title: 'Dengar & Ikuti Surah',
    desc: 'Pilih surah & rentang ayat, lalu Qari membacakan otomatis dari awal hingga selesai.',
    badge: 'Murajaah Audio',
  },
  {
    id: 'iqra',
    slug: 'iqra',
    title: 'Belajar Iqra Pemula',
    desc: 'Kenal huruf Hijaiyah & Iqra 1 warna-warni khusus balita & anak 2 tahunan.',
    badge: 'Usia 2+ Tahun',
  },
];

export function findModeBySlug(slug) {
  return GAME_MODES.find((m) => m.slug === slug || m.id === slug) || null;
}

// Asosiasi benda alam & sekitar (tanpa makhluk bernyawa, ramah adab sekolah Sunnah)
export const HIJAIYAH_LETTERS = [
  { id: 'alif', ar: 'ا', fathah: 'أَ', name: 'Alif', fathahRead: 'A', color: 'from-emerald-500 to-emerald-700', assoc: { icon: '🍎', word: 'Apel' } },
  { id: 'ba', ar: 'ب', fathah: 'بَ', name: 'Ba', fathahRead: 'Ba', color: 'from-amber-500 to-amber-700', assoc: { icon: '🏠', word: 'Rumah (Bait)' } },
  { id: 'ta', ar: 'ت', fathah: 'تَ', name: 'Ta', fathahRead: 'Ta', color: 'from-sky-500 to-sky-700', assoc: { icon: '🌴', word: 'Kurma (Tamr)' } },
  { id: 'tsa', ar: 'ث', fathah: 'ثَ', name: 'Tsa', fathahRead: 'Tsa', color: 'from-rose-500 to-rose-700', assoc: { icon: '🌧️', word: 'Hujan Salju' } },
  { id: 'jim', ar: 'ج', fathah: 'جَ', name: 'Jim', fathahRead: 'Ja', color: 'from-teal-500 to-teal-700', assoc: { icon: '⛰️', word: 'Gunung (Jabal)' } },
  { id: 'ha_kecil', ar: 'ح', fathah: 'حَ', name: 'Ha', fathahRead: 'Ha', color: 'from-indigo-500 to-indigo-700', assoc: { icon: '🪨', word: 'Batu (Hajar)' } },
  { id: 'kho', ar: 'خ', fathah: 'خَ', name: 'Kho', fathahRead: 'Kho', color: 'from-purple-500 to-purple-700', assoc: { icon: '⛺', word: 'Kemah' } },
  { id: 'dal', ar: 'د', fathah: 'دَ', name: 'Dal', fathahRead: 'Da', color: 'from-emerald-500 to-emerald-700', assoc: { icon: '🪣', word: 'Ember' } },
  { id: 'dzal', ar: 'ذ', fathah: 'ذَ', name: 'Dzal', fathahRead: 'Dza', color: 'from-amber-500 to-amber-700', assoc: { icon: '🌽', word: 'Jagung' } },
  { id: 'ro', ar: 'ر', fathah: 'رَ', name: 'Ro', fathahRead: 'Ro', color: 'from-sky-500 to-sky-700', assoc: { icon: '🍇', word: 'Delima' } },
  { id: 'za', ar: 'ز', fathah: 'زَ', name: 'Za', fathahRead: 'Za', color: 'from-rose-500 to-rose-700', assoc: { icon: '🌺', word: 'Bunga (Zahrah)' } },
  { id: 'sin', ar: 'س', fathah: 'سَ', name: 'Sin', fathahRead: 'Sa', color: 'from-teal-500 to-teal-700', assoc: { icon: '⛵', word: 'Perahu (Safinah)' } },
  { id: 'syin', ar: 'ش', fathah: 'شَ', name: 'Syin', fathahRead: 'Sya', color: 'from-indigo-500 to-indigo-700', assoc: { icon: '☀️', word: 'Matahari (Syams)' } },
  { id: 'shod', ar: 'ص', fathah: 'صَ', name: 'Shod', fathahRead: 'Sho', color: 'from-purple-500 to-purple-700', assoc: { icon: '📦', word: 'Kotak' } },
  { id: 'dhod', ar: 'ض', fathah: 'ضَ', name: 'Dhod', fathahRead: 'Dho', color: 'from-emerald-500 to-emerald-700', assoc: { icon: '💡', word: 'Cahaya' } },
  { id: 'tho', ar: 'ط', fathah: 'طَ', name: 'Tho', fathahRead: 'Tho', color: 'from-amber-500 to-amber-700', assoc: { icon: '🍽️', word: 'Piring' } },
  { id: 'zho', ar: 'ظ', fathah: 'ظَ', name: 'Zho', fathahRead: 'Zho', color: 'from-sky-500 to-sky-700', assoc: { icon: '✉️', word: 'Amplop' } },
  { id: 'ain', ar: 'ع', fathah: 'عَ', name: 'Ain', fathahRead: "'A", color: 'from-rose-500 to-rose-700', assoc: { icon: '🍯', word: 'Madu (Asal)' } },
  { id: 'ghoin', ar: 'غ', fathah: 'غَ', name: 'Ghoin', fathahRead: 'Gho', color: 'from-teal-500 to-teal-700', assoc: { icon: '☁️', word: 'Awan (Ghoim)' } },
  { id: 'fa', ar: 'ف', fathah: 'فَ', name: 'Fa', fathahRead: 'Fa', color: 'from-indigo-500 to-indigo-700', assoc: { icon: '🍓', word: 'Buah' } },
  { id: 'qof', ar: 'ق', fathah: 'قَ', name: 'Qof', fathahRead: 'Qo', color: 'from-purple-500 to-purple-700', assoc: { icon: '🌙', word: 'Bulan (Qamar)' } },
  { id: 'kaf', ar: 'ك', fathah: 'كَ', name: 'Kaf', fathahRead: 'Ka', color: 'from-emerald-500 to-emerald-700', assoc: { icon: '📖', word: 'Buku (Kitab)' } },
  { id: 'lam', ar: 'ل', fathah: 'لَ', name: 'Lam', fathahRead: 'La', color: 'from-amber-500 to-amber-700', assoc: { icon: '🍋', word: 'Lemon' } },
  { id: 'mim', ar: 'م', fathah: 'مَ', name: 'Mim', fathahRead: 'Ma', color: 'from-sky-500 to-sky-700', assoc: { icon: '💧', word: "Air (Ma')" } },
  { id: 'nun', ar: 'ن', fathah: 'نَ', name: 'Nun', fathahRead: 'Na', color: 'from-rose-500 to-rose-700', assoc: { icon: '⭐', word: 'Bintang (Najm)' } },
  { id: 'wau', ar: 'و', fathah: 'وَ', name: 'Wau', fathahRead: 'Wa', color: 'from-teal-500 to-teal-700', assoc: { icon: '🌹', word: 'Mawar (Wardah)' } },
  { id: 'ha_besar', ar: 'ه', fathah: 'هَ', name: 'Ha', fathahRead: 'Ha', color: 'from-indigo-500 to-indigo-700', assoc: { icon: '🎁', word: 'Hadiah' } },
  { id: 'ya', ar: 'ي', fathah: 'يَ', name: 'Ya', fathahRead: 'Ya', color: 'from-purple-500 to-purple-700', assoc: { icon: '💎', word: 'Permata' } },
];

export const IQRA_PACKS = [
  { id: 'iqra-1', title: 'Kelompok 1: Alif – Kho', subtitle: '7 Huruf Pertama (أ – خ)', start: 0, end: 7, useFathah: false, badge: 'Langkah 1' },
  { id: 'iqra-2', title: 'Kelompok 2: Dal – Dhod', subtitle: '8 Huruf Tengah (د – ض)', start: 7, end: 15, useFathah: false, badge: 'Langkah 2' },
  { id: 'iqra-3', title: 'Kelompok 3: Tho – Qof', subtitle: '6 Huruf Lanjut (ط – ق)', start: 15, end: 21, useFathah: false, badge: 'Langkah 3' },
  { id: 'iqra-4', title: 'Kelompok 4: Kaf – Ya', subtitle: '7 Huruf Terakhir (ك – ي)', start: 21, end: 28, useFathah: false, badge: 'Langkah 4' },
  { id: 'iqra-fathah', title: 'Iqra 1: A – Ya (Baris Atas)', subtitle: 'Lengkap 28 Huruf Baris Atas / Fathah (أَ – يَ)', start: 0, end: 28, useFathah: true, badge: 'Iqra 1' },
];

export function resolveIqraLetters(packId) {
  const pack = IQRA_PACKS.find((p) => p.id === packId) || IQRA_PACKS[0];
  return {
    pack,
    letters: HIJAIYAH_LETTERS.slice(pack.start, pack.end),
  };
}

function pickPreferredVoice(voices, preferMale = true) {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const idVoices = voices.filter((v) => String(v.lang || '').toLowerCase().startsWith('id'));
  const msVoices = voices.filter((v) => String(v.lang || '').toLowerCase().startsWith('ms'));
  const pool = idVoices.length > 0 ? idVoices : msVoices.length > 0 ? msVoices : voices;

  if (preferMale) {
    const maleKeywords = ['ardi', 'andika', 'rizal', 'male', 'laki', 'pria', 'naayf', 'maged', 'tariq', 'hamed', 'guy', 'david'];
    const maleMatch = pool.find((v) =>
      maleKeywords.some((kw) => String(v.name || '').toLowerCase().includes(kw))
    );
    if (maleMatch) return maleMatch;
  }
  return pool[0] || null;
}

export function getIqraAudioUrl(letterId, useFathah = false) {
  if (useFathah) {
    const ext = letterId === 'zho' ? 'mp3' : 'm4a';
    return `/audio/iqra-fathah/${encodeURIComponent(letterId)}.${ext}`;
  }
  return `/audio/iqra/${encodeURIComponent(letterId)}.mp3`;
}

export function speakIqraSound(spokenText, enabled = true, { preferMale = true } = {}) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(spokenText);
      const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      const chosen = pickPreferredVoice(voices, preferMale);
      if (chosen) {
        utter.voice = chosen;
        utter.lang = chosen.lang;
      } else {
        utter.lang = 'id-ID';
      }
      // Nada lebih tegas & mantap namun tetap ramah dan jelas untuk anak-anak
      utter.rate = 0.86;
      utter.pitch = preferMale ? 0.82 : 1.02;
      window.speechSynthesis.speak(utter);
    }
  } catch {
    // Abaikan jika browser tidak mendukung Web Speech
  }
}

export function generateIqraQuestions({ packId = 'iqra-1', count = 5 }) {
  const { pack, letters } = resolveIqraLetters(packId);
  const picked = shuffleArray(letters).slice(0, Math.min(count, letters.length));
  return picked.map((target, idx) => {
    const others = shuffleArray(letters.filter((l) => l.id !== target.id));
    const distractor = others[0] || HIJAIYAH_LETTERS.find((l) => l.id !== target.id);
    const useFathah = Boolean(pack.useFathah);

    const options = shuffleArray([
      {
        id: target.id,
        glyph: useFathah ? target.fathah : target.ar,
        label: useFathah ? target.fathahRead : target.name,
        color: target.color,
        isCorrect: true,
      },
      {
        id: distractor.id,
        glyph: useFathah ? distractor.fathah : distractor.ar,
        label: useFathah ? distractor.fathahRead : distractor.name,
        color: distractor.color,
        isCorrect: false,
      },
    ]);

    return {
      uid: `q-iqra-${idx}-${target.id}`,
      mode: 'iqra',
      useFathah,
      targetId: target.id,
      targetGlyph: useFathah ? target.fathah : target.ar,
      targetLabel: useFathah ? target.fathahRead : target.name,
      options,
    };
  });
}

// Generator Game Balon Huruf (3 balon melayang pelan, 1 target + 2 pengecoh)
export function generateBalloonQuestions({ packId = 'iqra-1', count = 5 }) {
  const { pack, letters } = resolveIqraLetters(packId);
  const picked = shuffleArray(letters).slice(0, Math.min(count, letters.length));
  const useFathah = Boolean(pack.useFathah);

  return picked.map((target, idx) => {
    const others = shuffleArray(letters.filter((l) => l.id !== target.id)).slice(0, 2);
    const balloons = shuffleArray([target, ...others]).map((item, bIdx) => ({
      id: item.id,
      glyph: useFathah ? item.fathah : item.ar,
      label: useFathah ? item.fathahRead : item.name,
      color: item.color,
      isCorrect: item.id === target.id,
      lane: bIdx,
    }));

    return {
      uid: `q-balon-${idx}-${target.id}`,
      mode: 'balon',
      useFathah,
      targetId: target.id,
      targetGlyph: useFathah ? target.fathah : target.ar,
      targetLabel: useFathah ? target.fathahRead : target.name,
      balloons,
    };
  });
}

// Generator Kotak Kejutan (3 kotak kado per ronde)
export function generateMysteryBoxRounds({ packId = 'iqra-1', count = 5 }) {
  const { pack, letters } = resolveIqraLetters(packId);
  const useFathah = Boolean(pack.useFathah);
  const rounds = [];

  for (let r = 0; r < count; r++) {
    const chosen = shuffleArray(letters).slice(0, Math.min(3, letters.length));
    rounds.push({
      uid: `q-kado-${r}`,
      boxes: chosen.map((item) => ({
        id: item.id,
        glyph: useFathah ? item.fathah : item.ar,
        label: useFathah ? item.fathahRead : item.name,
        color: item.color,
        assoc: item.assoc,
      })),
    });
  }
  return rounds;
}

export function getAyahAudioUrl(reciterId, surahNumber, ayahNumber) {
  const reciter = RECITERS.some((r) => r.id === reciterId) ? reciterId : 'Husary_128kbps';
  const s = String(surahNumber).padStart(3, '0');
  const a = String(ayahNumber).padStart(3, '0');
  return `https://everyayah.com/data/${reciter}/${s}${a}.mp3`;
}

// Efek suara ketukan lembut berbasis Web Audio API (tanpa musik/lagu)
let audioCtx = null;
export function playFeedbackChime(isSuccess, enabled = true) {
  if (!enabled || typeof window === 'undefined') return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  try {
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const now = audioCtx.currentTime;
    const playTone = (freq, startOffset, duration, gainPeak) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    if (isSuccess) {
      playTone(587.33, 0, 0.14, 0.12); // D5
      playTone(880.0, 0.09, 0.22, 0.14); // A5
    } else {
      playTone(260, 0, 0.16, 0.1);
      playTone(210, 0.1, 0.2, 0.08);
    }
  } catch {
    // Abaikan jika browser memblokir AudioContext
  }
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function resolveSurahPool(levelId, customSurahNumbers = []) {
  if (levelId === 'custom') {
    const selected = new Set(customSurahNumbers);
    const list = JUZ30_SURAHS.filter((s) => selected.has(s.number));
    return list.length > 0 ? list : JUZ30_SURAHS.filter((s) => s.number >= 106);
  }
  const pack = LEVEL_PACKS.find((p) => p.id === levelId) || LEVEL_PACKS[0];
  return JUZ30_SURAHS.filter((s) => s.number >= pack.range[0] && s.number <= pack.range[1]);
}

function getChoiceCount(levelId) {
  if (levelId === 'level-1') return 3;
  return 4;
}

function getPuzzleSize(levelId) {
  if (levelId === 'level-1' || levelId === 'level-2') return 3;
  return 4;
}

// Hitung teks Arab terpendek yang unik agar soal Tebak Surah tidak membingungkan
function buildTextFrequencyMap() {
  const freq = new Map();
  for (const s of JUZ30_SURAHS) {
    for (const a of s.ayahs) {
      freq.set(a.ar, (freq.get(a.ar) || 0) + 1);
    }
  }
  return freq;
}

const AYAH_FREQ_MAP = buildTextFrequencyMap();

export function generateGameQuestions({ mode, levelId, customSurahNumbers = [], count = 8 }) {
  const pool = resolveSurahPool(levelId, customSurahNumbers);
  const choiceCount = getChoiceCount(levelId);
  const puzzleSize = getPuzzleSize(levelId);

  if (mode === 'sambung') {
    // Kumpulkan semua pasangan (ayat[i] -> ayat[i+1]) yang valid dari pool
    const candidates = [];
    for (const s of pool) {
      for (let i = 0; i < s.ayahs.length - 1; i++) {
        candidates.push({ surah: s, idx: i });
      }
    }
    const picked = shuffleArray(candidates).slice(0, Math.min(count, candidates.length));

    return picked.map((item, qIdx) => {
      const { surah, idx } = item;
      const promptAyah = surah.ayahs[idx];
      const answerAyah = surah.ayahs[idx + 1];

      // Cari pengecoh: utamakan dari surah yang sama dulu, lalu pool lain
      const sameSurahOthers = surah.ayahs
        .filter((a) => a.n !== answerAyah.n && a.n !== promptAyah.n && a.ar !== answerAyah.ar)
        .map((a) => ({
          id: `${surah.number}:${a.n}`,
          surahNumber: surah.number,
          surahName: getSurahDisplayName(surah),
          ayahNumber: a.n,
          ar: a.ar,
          tr: a.id,
        }));

      const poolOthers = [];
      for (const s of pool) {
        if (s.number === surah.number) continue;
        for (const a of s.ayahs) {
          if (a.ar !== answerAyah.ar && a.ar !== promptAyah.ar) {
            poolOthers.push({
              id: `${s.number}:${a.n}`,
              surahNumber: s.number,
              surahName: getSurahDisplayName(s),
              ayahNumber: a.n,
              ar: a.ar,
              tr: a.id,
            });
          }
        }
      }

      const fallbackOthers = [];
      if (sameSurahOthers.length + poolOthers.length < choiceCount - 1) {
        for (const s of JUZ30_SURAHS) {
          if (pool.some((p) => p.number === s.number)) continue;
          for (const a of s.ayahs) {
            if (a.ar !== answerAyah.ar && a.ar !== promptAyah.ar) {
              fallbackOthers.push({
                id: `${s.number}:${a.n}`,
                surahNumber: s.number,
                surahName: getSurahDisplayName(s),
                ayahNumber: a.n,
                ar: a.ar,
                tr: a.id,
              });
            }
          }
        }
      }

      const combinedDistractors = [
        ...shuffleArray(sameSurahOthers),
        ...shuffleArray(poolOthers),
        ...shuffleArray(fallbackOthers),
      ];
      const distractors = [];
      const usedText = new Set([answerAyah.ar, promptAyah.ar]);
      for (const d of combinedDistractors) {
        if (distractors.length >= choiceCount - 1) break;
        if (!usedText.has(d.ar)) {
          usedText.add(d.ar);
          distractors.push(d);
        }
      }

      const correctOption = {
        id: `${surah.number}:${answerAyah.n}`,
        surahNumber: surah.number,
        surahName: getSurahDisplayName(surah),
        ayahNumber: answerAyah.n,
        ar: answerAyah.ar,
        tr: answerAyah.id,
        isCorrect: true,
      };

      const options = shuffleArray([
        correctOption,
        ...distractors.map((d) => ({ ...d, isCorrect: false })),
      ]);

      return {
        uid: `q-sambung-${qIdx}-${surah.number}-${promptAyah.n}`,
        mode: 'sambung',
        surahNumber: surah.number,
        surahName: getSurahDisplayName(surah),
        surahArabic: surah.nameArabic,
        promptAyah,
        answerAyah,
        options,
      };
    });
  }

  if (mode === 'tebak_surah') {
    // Hindari ayat kembar antar surah (mis. "Fabi-ayyi..." atau huruf muqatta'ah identik jika ada)
    const candidates = [];
    for (const s of pool) {
      for (const a of s.ayahs) {
        if (AYAH_FREQ_MAP.get(a.ar) === 1) {
          candidates.push({ surah: s, ayah: a });
        }
      }
    }
    const picked = shuffleArray(candidates).slice(0, Math.min(count, candidates.length));

    return picked.map((item, qIdx) => {
      const { surah, ayah } = item;
      // Pengecoh surah: utamakan dari pool dulu, lalu Juz 30 lain jika pool kecil (mis. pilih 1 surah)
      const samePoolSurahs = pool.filter((s) => s.number !== surah.number);
      const otherJuzSurahs = JUZ30_SURAHS.filter(
        (s) => s.number !== surah.number && !samePoolSurahs.some((p) => p.number === s.number)
      );
      const distractors = [
        ...shuffleArray(samePoolSurahs),
        ...shuffleArray(otherJuzSurahs),
      ].slice(0, choiceCount - 1);

      const options = shuffleArray([
        {
          surahNumber: surah.number,
          nameLatin: getSurahDisplayName(surah),
          nameArabic: surah.nameArabic,
          ayahCount: surah.ayahCount,
          isCorrect: true,
        },
        ...distractors.map((d) => ({
          surahNumber: d.number,
          nameLatin: getSurahDisplayName(d),
          nameArabic: d.nameArabic,
          ayahCount: d.ayahCount,
          isCorrect: false,
        })),
      ]);

      return {
        uid: `q-tebak-${qIdx}-${surah.number}-${ayah.n}`,
        mode: 'tebak_surah',
        surahNumber: surah.number,
        surahName: getSurahDisplayName(surah),
        surahArabic: surah.nameArabic,
        promptAyah: ayah,
        options,
      };
    });
  }

  if (mode === 'lengkapi_kata') {
    const hasArabicLetter = (token) => /[\u0621-\u064A\u0671]/.test(token);
    const getRealIndices = (words) =>
      words.reduce((acc, w, idx) => {
        if (hasArabicLetter(w)) acc.push(idx);
        return acc;
      }, []);

    const candidates = [];
    for (const s of pool) {
      for (const a of s.ayahs) {
        const words = a.ar.trim().split(/\s+/).filter(Boolean);
        const realIndices = getRealIndices(words);
        if (realIndices.length >= 4) {
          candidates.push({ surah: s, ayah: a, words, realIndices });
        }
      }
    }
    // Fallback jika semua ayat di surah terpilih pendek (<4 kata)
    if (candidates.length === 0) {
      for (const s of pool) {
        for (const a of s.ayahs) {
          const words = a.ar.trim().split(/\s+/).filter(Boolean);
          const realIndices = getRealIndices(words);
          if (realIndices.length >= 3) {
            candidates.push({ surah: s, ayah: a, words, realIndices });
          }
        }
      }
    }

    const picked = shuffleArray(candidates).slice(0, Math.min(count, candidates.length));
    const positionTypes = ['awal', 'tengah', 'akhir'];

    // Kumpulan kata pengecoh (hanya kata Arab asli, bukan tanda waqaf berdiri sendiri)
    const allWordSet = new Set();
    for (const s of pool) {
      for (const a of s.ayahs) {
        a.ar.trim().split(/\s+/).forEach((w) => {
          if (w && w.length >= 2 && hasArabicLetter(w)) allWordSet.add(w);
        });
      }
    }
    if (allWordSet.size < 12) {
      for (const s of JUZ30_SURAHS) {
        for (const a of s.ayahs) {
          a.ar.trim().split(/\s+/).forEach((w) => {
            if (w && w.length >= 2 && hasArabicLetter(w)) allWordSet.add(w);
          });
          if (allWordSet.size >= 40) break;
        }
        if (allWordSet.size >= 40) break;
      }
    }
    const allWordPool = Array.from(allWordSet);

    return picked.map((item, qIdx) => {
      const { surah, ayah, words, realIndices } = item;
      const posType = positionTypes[qIdx % positionTypes.length];
      let blankIdx = realIndices[0];
      if (posType === 'tengah') {
        blankIdx = realIndices[Math.floor(realIndices.length / 2)];
      } else if (posType === 'akhir') {
        blankIdx = realIndices[realIndices.length - 1];
      }

      const missingWord = words[blankIdx];
      const distractors = shuffleArray(allWordPool.filter((w) => w !== missingWord)).slice(0, choiceCount - 1);
      const options = shuffleArray([
        { id: `w-ok-${missingWord}`, word: missingWord, isCorrect: true },
        ...distractors.map((w, dIdx) => ({ id: `w-${dIdx}-${w}`, word: w, isCorrect: false })),
      ]);

      return {
        uid: `q-kata-${qIdx}-${surah.number}-${ayah.n}-${blankIdx}`,
        mode: 'lengkapi_kata',
        surahNumber: surah.number,
        surahName: getSurahDisplayName(surah),
        surahArabic: surah.nameArabic,
        promptAyah: ayah,
        words,
        blankIdx,
        positionType: posType,
        missingWord,
        options,
      };
    });
  }

  // Mode 3: susun_ayat (Puzzle Susun Ayat)
  const puzzleCandidates = [];
  for (const s of pool) {
    const size = Math.min(puzzleSize, s.ayahs.length);
    if (size < 3) continue;
    for (let start = 0; start <= s.ayahs.length - size; start++) {
      puzzleCandidates.push({
        surah: s,
        segment: s.ayahs.slice(start, start + size),
      });
    }
  }

  const pickedPuzzles = shuffleArray(puzzleCandidates).slice(0, Math.min(count, puzzleCandidates.length));
  return pickedPuzzles.map((item, qIdx) => {
    const ordered = item.segment.map((a) => ({
      id: `${item.surah.number}:${a.n}`,
      surahNumber: item.surah.number,
      ayahNumber: a.n,
      ar: a.ar,
      tr: a.id,
    }));

    let shuffled = shuffleArray(ordered);
    // Pastikan urutan awal benar-benar teracak
    if (shuffled.every((x, idx) => x.ayahNumber === ordered[idx].ayahNumber) && shuffled.length > 1) {
      shuffled = [...shuffled.slice(1), shuffled[0]];
    }

    return {
      uid: `q-susun-${qIdx}-${item.surah.number}-${ordered[0].ayahNumber}`,
      mode: 'susun_ayat',
      surahNumber: item.surah.number,
      surahName: getSurahDisplayName(item.surah),
      surahArabic: item.surah.nameArabic,
      orderedAyahs: ordered,
      shuffledAyahs: shuffled,
    };
  });
}

// Hitung Bintang 1-3 berdasarkan akurasi
export function computeStars(correctCount, totalCount) {
  if (!totalCount) return 0;
  const pct = (correctCount / totalCount) * 100;
  if (pct >= 90) return 3;
  if (pct >= 65) return 2;
  if (pct >= 40) return 1;
  return 0;
}

// Penyimpanan progres di localStorage
const STORAGE_KEY = 'mias_murajaah_progress_v1';

const DEFAULT_PROGRESS = {
  totalSessions: 0,
  totalCorrect: 0,
  bestStars: {}, // { `${mode}_${levelId}`: 0..3 }
  bestScores: {}, // { `${mode}_${levelId}`: number }
  reciterId: 'Husary_128kbps',
  sfxEnabled: true,
  autoPlayAudio: true,
};

export function loadLocalProgress() {
  if (typeof window === 'undefined') return { ...DEFAULT_PROGRESS };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      bestStars: parsed?.bestStars || {},
      bestScores: parsed?.bestScores || {},
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveLocalProgress(next) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Abaikan kuota storage penuh / mode privat
  }
}
