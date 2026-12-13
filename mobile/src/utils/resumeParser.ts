import { File } from 'expo-file-system';
import { inflateSync, unzlibSync, unzipSync } from 'fflate';

function decodeUtf8(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  } catch {
    let out = '';
    for (let i = 0; i < bytes.length; i += 1) {
      out += String.fromCharCode(bytes[i]);
    }
    return out;
  }
}

function bytesToLatin1(bytes: Uint8Array): string {
  const chunkSize = 8192;
  let result = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    result += String.fromCharCode(...slice);
  }
  return result;
}

function decodePdfLiteralString(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch !== '\\') {
      out += ch;
      continue;
    }
    i += 1;
    if (i >= raw.length) break;
    const esc = raw[i];
    if (esc === 'n') out += '\n';
    else if (esc === 'r') out += '\r';
    else if (esc === 't') out += '\t';
    else if (esc === 'b') out += '\b';
    else if (esc === 'f') out += '\f';
    else if (esc === '(' || esc === ')' || esc === '\\') out += esc;
    else if (esc >= '0' && esc <= '7') {
      let oct = esc;
      for (let k = 0; k < 2 && i + 1 < raw.length; k += 1) {
        const next = raw[i + 1];
        if (next >= '0' && next <= '7') {
          oct += next;
          i += 1;
        } else {
          break;
        }
      }
      out += String.fromCharCode(parseInt(oct, 8));
    } else if (esc === '\n' || esc === '\r') {
      // Line continuation
    } else {
      out += esc;
    }
  }

  // Handle UTF-16BE BOM if present
  if (out.length >= 2 && out.charCodeAt(0) === 0xfe && out.charCodeAt(1) === 0xff) {
    let utf16 = '';
    for (let i = 2; i + 1 < out.length; i += 2) {
      const code = (out.charCodeAt(i) << 8) | out.charCodeAt(i + 1);
      if (code !== 0) utf16 += String.fromCharCode(code);
    }
    return utf16;
  }

  return out;
}

function extractTextFromPdfContentStream(content: string): string {
  const parts: string[] = [];

  // Extract balanced (...) literal strings followed by Tj, ', ", or inside [...] TJ arrays
  const tjArrayRegex = /\[((?:[^[\]]|\([^)]*\))*)\]\s*TJ/g;
  let arrMatch: RegExpExecArray | null;
  while ((arrMatch = tjArrayRegex.exec(content)) !== null) {
    const inner = arrMatch[1];
    const strRegex = /\(((?:\\.|[^\\()])*)\)/g;
    let strMatch: RegExpExecArray | null;
    let line = '';
    while ((strMatch = strRegex.exec(inner)) !== null) {
      line += decodePdfLiteralString(strMatch[1]);
    }
    if (line.trim()) parts.push(line);
  }

  const tjSingleRegex = /\(((?:\\.|[^\\()])*)\)\s*(?:Tj|'|")/g;
  let singleMatch: RegExpExecArray | null;
  while ((singleMatch = tjSingleRegex.exec(content)) !== null) {
    const decoded = decodePdfLiteralString(singleMatch[1]);
    if (decoded.trim()) parts.push(decoded);
  }

  return parts.join(' ');
}

export function extractTextFromPdfBytes(bytes: Uint8Array): string {
  const raw = bytesToLatin1(bytes);
  const extractedSegments: string[] = [];

  // Search for stream ... endstream blocks
  let pos = 0;
  while (pos < raw.length) {
    const streamIdx = raw.indexOf('stream', pos);
    if (streamIdx === -1) break;

    let dataStart = streamIdx + 6;
    if (raw[dataStart] === '\r' && raw[dataStart + 1] === '\n') {
      dataStart += 2;
    } else if (raw[dataStart] === '\n' || raw[dataStart] === '\r') {
      dataStart += 1;
    } else {
      pos = streamIdx + 6;
      continue;
    }

    const endIdx = raw.indexOf('endstream', dataStart);
    if (endIdx === -1) break;

    const streamBytes = bytes.subarray(dataStart, endIdx);
    let contentText = '';

    // Try zlib / deflate decompression first
    try {
      const inflated = unzlibSync(streamBytes);
      contentText = bytesToLatin1(inflated);
    } catch {
      try {
        const inflated = inflateSync(streamBytes);
        contentText = bytesToLatin1(inflated);
      } catch {
        contentText = bytesToLatin1(streamBytes);
      }
    }

    if (contentText.includes('Tj') || contentText.includes('TJ')) {
      const seg = extractTextFromPdfContentStream(contentText);
      if (seg.trim()) extractedSegments.push(seg);
    }

    pos = endIdx + 9;
  }

  // Fallback: check top-level uncompressed content if no streams yielded text
  if (extractedSegments.length === 0) {
    const fallback = extractTextFromPdfContentStream(raw);
    if (fallback.trim()) extractedSegments.push(fallback);
  }

  return extractedSegments
    .join('\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function extractTextFromDocxBytes(bytes: Uint8Array): string {
  const entries = unzipSync(bytes);
  const docEntry = entries['word/document.xml'];
  if (!docEntry) {
    throw new Error('Invalid DOCX file: word/document.xml was not found.');
  }

  const xml = decodeUtf8(docEntry);
  return xml
    .replace(/<\/w:p>/g, '\n')
    .replace(/<w:br[^>]*\/>/g, '\n')
    .replace(/<w:tab[^>]*\/>/g, '\t')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function readPickedResumeFile(
  uri: string,
  fileName: string,
  mimeType?: string,
): Promise<{ bytes: Uint8Array; extractedText: string }> {
  const file = new File(uri);
  const bytes = await file.bytes();
  const lower = fileName.toLowerCase();

  let extractedText = '';
  if (lower.endsWith('.docx') || mimeType?.includes('wordprocessingml')) {
    extractedText = extractTextFromDocxBytes(bytes);
  } else if (lower.endsWith('.txt') || mimeType === 'text/plain') {
    extractedText = decodeUtf8(bytes).trim();
  } else {
    extractedText = extractTextFromPdfBytes(bytes);
  }

  return { bytes, extractedText };
}

const STOP_WORDS = new Set([
  'about', 'above', 'after', 'again', 'against', 'all', 'also', 'and', 'any',
  'are', 'because', 'been', 'before', 'being', 'below', 'between', 'both',
  'but', 'can', 'could', 'did', 'does', 'doing', 'down', 'during', 'each',
  'few', 'for', 'from', 'further', 'had', 'has', 'have', 'having', 'here',
  'hers', 'herself', 'him', 'himself', 'his', 'how', 'into', 'its', 'itself',
  'just', 'more', 'most', 'must', 'need', 'not', 'now', 'off', 'once', 'only',
  'other', 'our', 'ours', 'out', 'over', 'own', 'same', 'she', 'should',
  'some', 'such', 'than', 'that', 'the', 'their', 'them', 'then', 'there',
  'these', 'they', 'this', 'those', 'through', 'under', 'until', 'very',
  'was', 'were', 'what', 'when', 'where', 'which', 'while', 'who', 'whom',
  'why', 'will', 'with', 'would', 'you', 'your', 'yours', 'experience',
  'years', 'work', 'working', 'team', 'strong', 'skills', 'ability', 'role',
  'looking', 'preferred', 'required', 'responsibilities', 'qualifications',
  'candidate', 'build', 'using', 'including', 'knowledge', 'good', 'great',
]);

export function computeJobDescriptionMatch(
  resumeText: string,
  resumeSkills: string[],
  jobDescription: string,
): {
  matchPercentage: number;
  matchedKeywords: string[];
  missingKeywords: string[];
} {
  const jdClean = jobDescription.trim();
  if (!jdClean) {
    return { matchPercentage: 0, matchedKeywords: [], missingKeywords: [] };
  }

  const tokens = jdClean
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s/-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[./-]+|[./-]+$/g, ''))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

  const uniqueKeywords = Array.from(new Set(tokens)).slice(0, 35);
  if (uniqueKeywords.length === 0) {
    return { matchPercentage: 0, matchedKeywords: [], missingKeywords: [] };
  }

  const haystack = `${resumeText} ${resumeSkills.join(' ')}`.toLowerCase();
  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const kw of uniqueKeywords) {
    if (haystack.includes(kw)) {
      matchedKeywords.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  }

  const matchPercentage = Math.round(
    (matchedKeywords.length / uniqueKeywords.length) * 100,
  );

  return { matchPercentage, matchedKeywords, missingKeywords };
}
