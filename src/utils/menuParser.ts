import type { ParsedMenuCandidate } from '../types/pos';

function makeCandidateId(index: number): string {
  return `cand_${index}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Parses raw text lines (from PDF or OCR image) into menu dish candidates.
 * Handles common restaurant menu patterns:
 * - "Chicken Biryani ..... Rs 450"
 * - "Chicken Karahi - 1200"
 * - "Seekh Kabab PKR 350/-"
 * - Category headers like "BBQ", "RICE", "DRINKS:"
 */
export function parseMenuTextLines(rawText: string): ParsedMenuCandidate[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const results: ParsedMenuCandidate[] = [];
  let currentCategory = 'General';

  // Match trailing price like: Rs 450, PKR 1,200/-, 450, 450.00
  const priceAtEndRegex = /^(.*?)(?:[\s.\-–—:|]+)(?:(?:rs\.?|pkr)\s*)?(\d{1,6}(?:,\d{3})*(?:\.\d{1,2})?)\s*(?:\/-|rs\.?|pkr)?$/i;
  const priceOnlyRegex = /^(?:(?:rs\.?|pkr)\s*)?(\d{1,6}(?:,\d{3})*(?:\.\d{1,2})?)\s*(?:\/-|rs\.?|pkr)?$/i;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Skip obvious page numbers or noise
    if (/^page\s+\d+$/i.test(line) || line.length < 2) {
      continue;
    }

    const match = line.match(priceAtEndRegex);
    if (match) {
      const rawName = match[1].replace(/[.\-–—:|]+$/, '').trim();
      const numericPrice = Number(match[2].replace(/,/g, ''));
      if (rawName.length >= 2 && Number.isFinite(numericPrice) && numericPrice > 0) {
        results.push({
          id: makeCandidateId(results.length),
          name: rawName,
          category: currentCategory,
          price: Math.round(numericPrice),
          selected: true,
        });
        continue;
      }
    }

    // Handle 2-line format: Line 1 = Dish Name, Line 2 = Rs 450
    if (i + 1 < lines.length) {
      const nextPriceMatch = lines[i + 1].match(priceOnlyRegex);
      if (nextPriceMatch && !/\d/.test(line) && line.length >= 2 && line.length <= 50) {
        const numericPrice = Number(nextPriceMatch[1].replace(/,/g, ''));
        if (Number.isFinite(numericPrice) && numericPrice > 0) {
          results.push({
            id: makeCandidateId(results.length),
            name: line.replace(/[:\-–—]+$/, '').trim(),
            category: currentCategory,
            price: Math.round(numericPrice),
            selected: true,
          });
          i++; // consume price line
          continue;
        }
      }
    }

    // Otherwise treat short all-text header-like line as a category
    if (!/\d/.test(line) && line.length >= 3 && line.length <= 32) {
      const cleaned = line.replace(/[:\-–—]+$/, '').trim();
      if (cleaned.length >= 3) {
        currentCategory = cleaned;
      }
    }
  }

  return results;
}

/**
 * Parses tabular rows (from Excel / CSV / JSON) into menu candidates.
 */
export function parseTabularRows(rows: Array<Record<string, unknown>>): ParsedMenuCandidate[] {
  const results: ParsedMenuCandidate[] = [];

  for (const row of rows) {
    const normalized: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(row)) {
      normalized[k.trim().toLowerCase()] = v;
    }

    const nameVal =
      normalized['name'] ??
      normalized['dish'] ??
      normalized['item'] ??
      normalized['title'] ??
      normalized['dish name'] ??
      normalized['item name'] ??
      Object.values(row)[0];

    const priceVal =
      normalized['price'] ??
      normalized['rate'] ??
      normalized['amount'] ??
      normalized['selling price'] ??
      normalized['sale price'] ??
      Object.values(row)[1];

    const categoryVal =
      normalized['category'] ??
      normalized['section'] ??
      normalized['group'] ??
      normalized['type'] ??
      'General';

    const costVal =
      normalized['cost'] ??
      normalized['costprice'] ??
      normalized['cost price'] ??
      normalized['making cost'];

    const name = String(nameVal ?? '').trim();
    const cleanedPrice = String(priceVal ?? '')
      .replace(/rs\.?|pkr|,|\/-/gi, '')
      .trim();
    const price = Number(cleanedPrice);

    if (!name || !Number.isFinite(price) || price <= 0) {
      continue;
    }

    let costPrice: number | undefined;
    if (costVal !== undefined && costVal !== null && String(costVal).trim() !== '') {
      const cleanedCost = String(costVal)
        .replace(/rs\.?|pkr|,|\/-/gi, '')
        .trim();
      const parsedCost = Number(cleanedCost);
      if (Number.isFinite(parsedCost) && parsedCost >= 0) {
        costPrice = Math.round(parsedCost);
      }
    }

    results.push({
      id: makeCandidateId(results.length),
      name,
      category: String(categoryVal ?? 'General').trim() || 'General',
      price: Math.round(price),
      costPrice,
      selected: true,
    });
  }

  return results;
}
