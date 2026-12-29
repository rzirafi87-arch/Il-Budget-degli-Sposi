import { celebrationTypes } from './model';
import { categoryLabel, expenseCategories } from './categories';
import { exampleBudget, exampleCountries, roundNice } from './nationalBudgets';
import COUNTRIES from '@/data/config/countries.json';

describe('national example budgets', () => {
  it('covers every celebration type with guided categories only', () => {
    for (const type of celebrationTypes) {
      const example = exampleBudget(type, 'IT');
      expect(example.total).toBeGreaterThan(0);
      expect(example.rows.length).toBeGreaterThan(2);
      for (const row of example.rows) expect(expenseCategories(type)).toContain(row.category);
      // Rows are rounded shares of the total: they add up to about 100%.
      const sum = example.rows.reduce((a, r) => a + r.amount, 0);
      expect(Math.abs(sum - example.total) / example.total).toBeLessThan(0.05);
    }
  });
  it('covers wedding, baptism and eighteenth with translated items', () => {
    for (const type of ['wedding', 'baptism', 'eighteenth'] as const) {
      const example = exampleBudget(type, 'IT');
      expect(example.total).toBeGreaterThan(0);
      for (const row of example.rows) expect(categoryLabel(row.category, 'en')).not.toBe(row.category);
    }
    expect(exampleBudget('wedding', 'IT').total).toBe(25000);
  });
  it('has one entry for each active country, in its own currency', () => {
    const active = COUNTRIES.filter(c => c.available).map(c => c.code.toUpperCase()).sort();
    expect(Object.keys(exampleCountries).sort()).toEqual(active);
    expect(exampleBudget('birthday', 'MX').currency).toBe('MXN');
    expect(exampleBudget('birthday', 'gb').currency).toBe('GBP');
    expect(exampleBudget('birthday', 'BR').currency).toBe('BRL');
  });
  it('falls back to Italy and rounds to two significant figures', () => {
    expect(exampleBudget('fifty', null)).toEqual(exampleBudget('fifty', 'IT'));
    expect(exampleBudget('fifty', 'ZZ').currency).toBe('EUR');
    expect(roundNice(1234)).toBe(1200);
    expect(roundNice(87654)).toBe(88000);
    expect(roundNice(7)).toBe(7);
    const us = exampleBudget('birthday', 'US');
    expect(us.low).toBeLessThan(us.total);
    expect(us.high).toBeGreaterThan(us.total);
  });
});
