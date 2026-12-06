// Parser zero-dependency untuk mengimpor soal dari file Word (.docx) langsung di browser.
// Mendukung penomoran otomatis Word (w:numPr) maupun ketikan manual (1., a., A.),
// pembersihan typo/spasi otomatis, serta default kunci jawaban 'a' bila tidak ditandai.

const TYPO_RULES = [
  [/\bterimakasih\b/gi, 'terima kasih'],
  [/\bkhalayan\b/gi, 'khayalan'],
  [/\ba+s+es+men\b/gi, 'asesmen'],
  [/\bpraktek\b/gi, 'praktik'],
  [/\bresiko\b/gi, 'risiko'],
  [/\baktifitas\b/gi, 'aktivitas'],
  [/\bkreatifitas\b/gi, 'kreativitas'],
  [/\bnasehat\b/gi, 'nasihat'],
  [/\bijin\b/gi, 'izin'],
  [/\bapotik\b/gi, 'apotek'],
  [/\bfaham\b/gi, 'paham'],
  [/\bdimana\b/gi, 'di mana'],
  [/\bdisini\b/gi, 'di sini'],
  [/\bdisana\b/gi, 'di sana'],
  [/\bkemana\b/gi, 'ke mana'],
  [/\bkesini\b/gi, 'ke sini'],
  [/\bkesana\b/gi, 'ke sana'],
  [/\banalisa\b/gi, 'analisis'],
  [/\bdibawah\b/gi, 'di bawah'],
  [/\bdiatas\b/gi, 'di atas'],
];

function matchCase(source, replacement) {
  if (!source) return replacement;
  if (source === source.toUpperCase()) return replacement.toUpperCase();
  if (source[0] === source[0].toUpperCase()) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

export function cleanExamText(raw, { isOption = false } = {}) {
  let text = String(raw || '')
    .replace(/\u00a0/g, ' ')
    .replace(/\u2026/g, '...')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s+([,?!;:])/g, '$1')
    .replace(/([^\s(\["'“])(\()/g, '$1 $2')
    .replace(/([a-zA-Z0-9])([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF])/g, '$1 $2')
    .replace(/([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF])([a-zA-Z0-9])/g, '$1 $2')
    .replace(/\.{4,}/g, '...')
    .replace(/\.{2}(?!\.)/g, '...')
    .trim();

  TYPO_RULES.forEach(([pattern, replacement]) => {
    text = text.replace(pattern, (m) => matchCase(m, replacement));
  });

  if (isOption && text.length > 0 && /^[a-z]/.test(text)) {
    text = text[0].toUpperCase() + text.slice(1);
  }
  return text;
}

async function inflateRawBytes(compressed) {
  if (typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([compressed]).stream().pipeThrough(ds);
    const ab = await new Response(stream).arrayBuffer();
    return new Uint8Array(ab);
  }
  throw new Error('Browser ini belum mendukung DecompressionStream untuk membaca file .docx.');
}

// Baca arsip ZIP .docx lewat Central Directory (aman terhadap data descriptor flag bit-3)
async function extractDocxEntries(arrayBuffer, targetNames) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  const decoder = new TextDecoder('utf-8');

  // Cari End of Central Directory (EOCD) signature 0x06054b50 dari belakang
  let eocdOffset = -1;
  const minOffset = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (
      bytes[i] === 0x50 &&
      bytes[i + 1] === 0x4b &&
      bytes[i + 2] === 0x05 &&
      bytes[i + 3] === 0x06
    ) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('File bukan arsip .docx yang valid.');
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);
  const wanted = new Set(targetNames);
  const out = {};

  for (let i = 0; i < totalEntries && cdOffset + 46 <= bytes.length; i++) {
    if (view.getUint32(cdOffset, true) !== 0x02014b50) break;
    const method = view.getUint16(cdOffset + 10, true);
    const compSize = view.getUint32(cdOffset + 20, true);
    const nameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    const localOffset = view.getUint32(cdOffset + 42, true);

    const entryName = decoder.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
    cdOffset += 46 + nameLen + extraLen + commentLen;

    if (!wanted.has(entryName)) continue;

    // Baca Local File Header untuk posisi data sebenarnya
    if (view.getUint32(localOffset, true) !== 0x04034b50) continue;
    const lNameLen = view.getUint16(localOffset + 26, true);
    const lExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    const compSlice = bytes.subarray(dataStart, dataStart + compSize);

    let rawBytes;
    if (method === 0) {
      rawBytes = compSlice;
    } else if (method === 8) {
      rawBytes = await inflateRawBytes(compSlice);
    } else {
      throw new Error(`Metode kompresi ZIP (${method}) tidak didukung.`);
    }
    out[entryName] = decoder.decode(rawBytes);
  }

  return out;
}

function parseXmlDocument(xmlText) {
  if (typeof DOMParser !== 'undefined') {
    return new DOMParser().parseFromString(xmlText, 'application/xml');
  }
  throw new Error('DOMParser tidak tersedia di lingkungan ini.');
}

function getElementsByLocalName(root, localName) {
  if (!root) return [];
  const all = root.getElementsByTagName('*');
  const res = [];
  for (let i = 0; i < all.length; i++) {
    if (all[i].localName === localName) res.push(all[i]);
  }
  return res;
}

function getAttr(el, localAttrName) {
  if (!el || !el.attributes) return '';
  for (let i = 0; i < el.attributes.length; i++) {
    if (el.attributes[i].localName === localAttrName) {
      return el.attributes[i].value || '';
    }
  }
  return '';
}

function buildNumberingFormatMap(numberingXml) {
  const numIdToFmt = new Map();
  if (!numberingXml) return numIdToFmt;

  const doc = parseXmlDocument(numberingXml);
  const abstractMap = new Map();

  getElementsByLocalName(doc, 'abstractNum').forEach((absEl) => {
    const absId = getAttr(absEl, 'abstractNumId');
    const lvlMap = new Map();
    getElementsByLocalName(absEl, 'lvl').forEach((lvlEl) => {
      const ilvl = getAttr(lvlEl, 'ilvl') || '0';
      const fmtEl = getElementsByLocalName(lvlEl, 'numFmt')[0];
      const fmt = fmtEl ? getAttr(fmtEl, 'val') : '';
      lvlMap.set(ilvl, fmt);
    });
    abstractMap.set(absId, lvlMap);
  });

  getElementsByLocalName(doc, 'num').forEach((numEl) => {
    const numId = getAttr(numEl, 'numId');
    const absRef = getElementsByLocalName(numEl, 'abstractNumId')[0];
    const absId = absRef ? getAttr(absRef, 'val') : '';
    const lvlMap = abstractMap.get(absId);
    if (numId && lvlMap) {
      numIdToFmt.set(numId, lvlMap);
    }
  });

  return numIdToFmt;
}

function isHeaderOrInstructionLine(text) {
  const t = text.trim();
  const upper = t.toUpperCase();
  if (!t) return true;
  if (/^(UJIAN|ASESMEN|ASSESMEN|SD\s+ISLAM|TAMAN\s+KANAK|TK\s+ISLAM|TK\s+QUR|TAHUN\s+AJARAN|YAYASAN|LEMBAR\s+SOAL)/i.test(t)) return true;
  if (/^(NAMA|KELAS|MATA\s+PELAJARAN|MAPEL|PENGAJAR|GURU|HARI\s*\/\s*TGL|WAKTU|NO\.?\s*ABSEN|NILAI)\s*:/i.test(t)) return true;
  if (/^(PILIHLAH|JAWABLAH|BERILAH\s+TANDA|ISILAH\s+TITIK)/i.test(upper)) return true;
  return false;
}

function detectSectionChange(text) {
  const upper = text.toUpperCase().replace(/[^A-Z\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (/\bPILIHAN GANDA\b/.test(upper)) return 'pg';
  if (/\b(ISIAN|ESAI|ESAY|ESSAI|ESSAY|URAIAN)\b/.test(upper)) return 'essay';
  return null;
}

function extractParagraphText(p) {
  let out = '';
  const walk = (node) => {
    if (!node) return;
    const ln = node.localName;
    if (ln === 't' || ln === 'delText') {
      out += node.textContent || '';
      return;
    }
    if (ln === 'tab') {
      out += ' ';
      return;
    }
    if (ln === 'br' || ln === 'cr') {
      out += '\n';
      return;
    }
    const kids = node.childNodes || node.children || [];
    for (let i = 0; i < kids.length; i++) {
      walk(kids[i]);
    }
  };
  walk(p);
  return out;
}

export async function parseDocxQuestions(arrayBuffer) {
  const entries = await extractDocxEntries(arrayBuffer, ['word/document.xml', 'word/numbering.xml']);
  const docXml = entries['word/document.xml'];
  if (!docXml) {
    throw new Error('Tidak dapat menemukan isi dokumen (word/document.xml) di dalam file .docx.');
  }

  const numFmtMap = buildNumberingFormatMap(entries['word/numbering.xml']);
  const xmlDoc = parseXmlDocument(docXml);
  const paragraphs = getElementsByLocalName(xmlDoc, 'p');

  let section = 'pg';
  let sawFirstSectionOrQuestion = false;
  let essayUsesNumbers = false;
  const parsed = [];
  let currentPg = null;
  let fixedCount = 0;

  const flushCurrentPg = () => {
    if (currentPg && currentPg.text) {
      parsed.push(currentPg);
      currentPg = null;
    }
  };

  for (const p of paragraphs) {
    const rawText = extractParagraphText(p);
    const trimmedRaw = rawText
      .replace(/\u00a0/g, ' ')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .join('\n');
    if (!trimmedRaw) continue;

    // Deteksi pemisah bagian (Pilihan Ganda / Esai)
    const nextSec = detectSectionChange(trimmedRaw);
    if (nextSec) {
      flushCurrentPg();
      section = nextSec;
      if (nextSec === 'essay') essayUsesNumbers = false;
      sawFirstSectionOrQuestion = true;
      continue;
    }

    // Lewati kop / identitas ujian sebelum atau di sela header
    if (isHeaderOrInstructionLine(trimmedRaw)) {
      continue;
    }

    // Cek auto-numbering Word (w:numPr)
    const numPr = getElementsByLocalName(p, 'numPr')[0];
    let numFmt = '';
    let ilvl = '0';
    if (numPr) {
      const ilvlEl = getElementsByLocalName(numPr, 'ilvl')[0];
      const numIdEl = getElementsByLocalName(numPr, 'numId')[0];
      ilvl = ilvlEl ? getAttr(ilvlEl, 'val') || '0' : '0';
      const numId = numIdEl ? getAttr(numIdEl, 'val') : '';
      numFmt = numFmtMap.get(numId)?.get(ilvl) || '';
    }

    // Cek prefix manual (mis. "1. ..." atau "a. ..." / "A. ...")
    const manualOptMatch = trimmedRaw.match(/^([a-dA-D])[.)]\s*(.+)$/s);
    const manualNumMatch = trimmedRaw.match(/^([1-9]\d{0,2})[.)]\s+(.+)$/s);

    const isLetterNum = numFmt === 'lowerLetter' || numFmt === 'upperLetter';
    const isDecimalNum = numFmt === 'decimal';

    if (section === 'essay') {
      flushCurrentPg();
      sawFirstSectionOrQuestion = true;
      const hasEssayNum = Boolean(manualNumMatch || isDecimalNum);
      if (hasEssayNum) essayUsesNumbers = true;

      const bodyRaw = manualNumMatch ? manualNumMatch[2] : trimmedRaw;
      const cleaned = bodyRaw.split('\n').map((l) => cleanExamText(l, { isOption: false })).join('\n');
      if (cleaned !== bodyRaw.trim()) fixedCount++;

      const lastItem = parsed[parsed.length - 1];
      if (!hasEssayNum && essayUsesNumbers && lastItem && lastItem.type === 'essay') {
        lastItem.text = `${lastItem.text}\n${cleaned}`;
      } else {
        parsed.push({
          type: 'essay',
          text: cleaned,
          options: { a: '', b: '', c: '', d: '' },
          correctAnswer: '',
        });
      }
      continue;
    }

    // Mode Pilihan Ganda
    if (isLetterNum || (manualOptMatch && currentPg)) {
      if (!currentPg) continue;
      const rawOpt = manualOptMatch ? manualOptMatch[2] : trimmedRaw;
      const cleanedOpt = cleanExamText(rawOpt, { isOption: true });
      if (cleanedOpt !== rawOpt.trim()) fixedCount++;

      let targetKey = manualOptMatch ? manualOptMatch[1].toLowerCase() : '';
      if (!targetKey) {
        const keys = ['a', 'b', 'c', 'd'];
        targetKey = keys.find((k) => !currentPg.options[k]) || '';
      }
      if (targetKey && ['a', 'b', 'c', 'd'].includes(targetKey)) {
        currentPg.options[targetKey] = cleanedOpt;
      }
      continue;
    }

    // Deteksi pertanyaan baru vs sub-list di dalam pertanyaan yang belum punya opsi
    const filledOptsCount = currentPg
      ? ['a', 'b', 'c', 'd'].filter((k) => Boolean(currentPg.options[k])).length
      : 0;

    const isSubItemBeforeOptions =
      currentPg &&
      filledOptsCount === 0 &&
      (Number(ilvl) > 0 || Boolean(manualNumMatch) || isDecimalNum);

    if (!isSubItemBeforeOptions && (isDecimalNum || manualNumMatch || !currentPg || filledOptsCount >= 3)) {
      flushCurrentPg();
      sawFirstSectionOrQuestion = true;
      const bodyRaw = manualNumMatch ? manualNumMatch[2] : trimmedRaw;
      const cleanedQ = bodyRaw.split('\n').map((l) => cleanExamText(l, { isOption: false })).join('\n');
      if (cleanedQ !== bodyRaw.trim()) fixedCount++;
      currentPg = {
        type: 'pg',
        text: cleanedQ,
        options: { a: '', b: '', c: '', d: '' },
        correctAnswer: 'a', // Default A sesuai ketentuan
      };
    } else if (sawFirstSectionOrQuestion && currentPg) {
      // Baris lanjutan atau sub-daftar (1. Burung, 2. Ikan) sebelum opsi a muncul
      const cleanedCont = trimmedRaw.split('\n').map((l) => cleanExamText(l, { isOption: false })).join('\n');
      currentPg.text = `${currentPg.text}\n${cleanedCont}`;
    }
  }

  flushCurrentPg();

  const pgCount = parsed.filter((q) => q.type === 'pg').length;
  const essayCount = parsed.filter((q) => q.type === 'essay').length;
  return {
    questions: parsed,
    stats: {
      total: parsed.length,
      pgCount,
      essayCount,
      fixedCount,
    },
  };
}
