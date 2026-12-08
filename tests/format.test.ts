import { describe, it, expect } from 'vitest';
import { formatSaved } from '@/lib/format';

const NOW = new Date('2026-12-08T12:00:00Z');

describe('formatSaved', () => {
  it('« gardé en <mois> » pour une date ancienne de la même année', () => {
    expect(formatSaved('2026-06-12T10:00:00Z', false, NOW)).toBe('gardé en juin');
  });
  it('ajoute l’année si elle diffère', () => {
    expect(formatSaved('2025-03-01T10:00:00Z', false, NOW)).toBe('gardé en mars 2025');
  });
  it('version courte relative pour les ajouts récents', () => {
    expect(formatSaved('2026-12-08T10:00:00Z', true, NOW)).toBe('il y a 2 h');
    expect(formatSaved('2026-12-07T10:00:00Z', true, NOW)).toBe('hier');
  });
});
