import { describe, expect, it } from 'vitest';
import { parseMenuTextLines, parseTabularRows } from '../utils/menuParser';

describe('parseMenuTextLines', () => {
  it('extracts categories and dishes with Rs / PKR prices', () => {
    const sample = `
      Rice Specials
      Chicken Biryani ..... Rs 450
      Beef Pulao - PKR 550/-
      BBQ:
      Seekh Kabab 350
      Page 1
    `;
    const parsed = parseMenuTextLines(sample);
    expect(parsed).toHaveLength(3);
    expect(parsed[0]).toMatchObject({ name: 'Chicken Biryani', category: 'Rice Specials', price: 450 });
    expect(parsed[1]).toMatchObject({ name: 'Beef Pulao', category: 'Rice Specials', price: 550 });
    expect(parsed[2]).toMatchObject({ name: 'Seekh Kabab', category: 'BBQ', price: 350 });
  });

  it('handles 2-line dish name + price layout from OCR/PDF', () => {
    const sample = `
      Karahi
      Mutton Karahi
      Rs 2,400
    `;
    const parsed = parseMenuTextLines(sample);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({ name: 'Mutton Karahi', category: 'Karahi', price: 2400 });
  });
});

describe('parseTabularRows', () => {
  it('parses Excel/CSV/JSON rows with optional cost price', () => {
    const rows = [
      { Name: 'Zinger Burger', Category: 'Fast Food', Price: 'Rs 550', Cost: '300' },
      { Dish: 'Fries', Section: 'Sides', Rate: 200 },
      { Name: 'Invalid Row', Price: 'abc' },
    ];
    const parsed = parseTabularRows(rows);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toMatchObject({ name: 'Zinger Burger', category: 'Fast Food', price: 550, costPrice: 300 });
    expect(parsed[1]).toMatchObject({ name: 'Fries', category: 'Sides', price: 200, costPrice: undefined });
  });
});
