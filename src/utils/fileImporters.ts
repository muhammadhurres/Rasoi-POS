import * as XLSX from 'xlsx';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { createWorker } from 'tesseract.js';
import type { ParsedMenuCandidate } from '../types/pos';
import { parseMenuTextLines, parseTabularRows } from './menuParser';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export async function importMenuFromFile(
  file: File,
  onProgress?: (status: string) => void,
): Promise<{ candidates: ParsedMenuCandidate[]; rawText?: string }> {
  const nameLower = file.name.toLowerCase();

  // 1. JSON
  if (nameLower.endsWith('.json') || file.type === 'application/json') {
    onProgress?.('Reading JSON file...');
    const text = await file.text();
    const parsed = JSON.parse(text);
    const rows = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.menuItems) ? parsed.menuItems : [];
    return { candidates: parseTabularRows(rows) };
  }

  // 2. Excel / CSV
  if (
    nameLower.endsWith('.xlsx') ||
    nameLower.endsWith('.xls') ||
    nameLower.endsWith('.csv') ||
    file.type.includes('spreadsheet') ||
    file.type === 'text/csv'
  ) {
    onProgress?.('Reading spreadsheet...');
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) return { candidates: [] };
    const sheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
    return { candidates: parseTabularRows(rows) };
  }

  // 3. PDF
  if (nameLower.endsWith('.pdf') || file.type === 'application/pdf') {
    onProgress?.('Extracting text from PDF...');
    const buffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
    const pageTexts: string[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      onProgress?.(`Reading PDF page ${pageNum} of ${pdf.numPages}...`);
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      // Group text items by approximate Y coordinate to preserve lines
      const linesMap = new Map<number, Array<{ x: number; str: string }>>();
      for (const item of content.items) {
        if (!('str' in item) || !item.str || !item.str.trim()) continue;
        const y = Math.round((item.transform?.[5] ?? 0) / 4) * 4;
        const x = item.transform?.[4] ?? 0;
        const arr = linesMap.get(y) ?? [];
        arr.push({ x, str: item.str });
        linesMap.set(y, arr);
      }
      const sortedYs = Array.from(linesMap.keys()).sort((a, b) => b - a);
      for (const y of sortedYs) {
        const lineStr = (linesMap.get(y) ?? [])
          .sort((a, b) => a.x - b.x)
          .map((t) => t.str)
          .join(' ');
        pageTexts.push(lineStr);
      }
    }

    const rawText = pageTexts.join('\n');
    return { candidates: parseMenuTextLines(rawText), rawText };
  }

  // 4. Image / Printed Menu Photo (OCR)
  if (
    file.type.startsWith('image/') ||
    /\.(png|jpe?g|webp|bmp|gif)$/i.test(nameLower)
  ) {
    onProgress?.('Scanning menu photo (OCR)...');
    const worker = await createWorker('eng', 1, {
      logger: (m) => {
        if (m.status === 'recognizing text') {
          onProgress?.(`Scanning photo... ${Math.round((m.progress || 0) * 100)}%`);
        }
      },
    });
    try {
      const { data } = await worker.recognize(file);
      return { candidates: parseMenuTextLines(data.text), rawText: data.text };
    } finally {
      await worker.terminate();
    }
  }

  // 5. Plain text fallback (.txt, etc.)
  onProgress?.('Reading text file...');
  const text = await file.text();
  return { candidates: parseMenuTextLines(text), rawText: text };
}
