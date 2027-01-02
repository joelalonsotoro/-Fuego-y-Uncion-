import type { CultoItem, EventoItem } from '../types';

export interface UpcomingItem {
  id: string;
  kind: 'culto' | 'evento';
  label: string;
  title: string;
  dateText: string;
  timeText?: string;
  description: string;
  diffDays: number | null;
  culto?: CultoItem;
  evento?: EventoItem;
}

const SPANISH_MONTHS: Record<string, number> = {
  ene: 0,
  enero: 0,
  feb: 1,
  febrero: 1,
  mar: 2,
  marzo: 2,
  abr: 3,
  abril: 3,
  may: 4,
  mayo: 4,
  jun: 5,
  junio: 5,
  jul: 6,
  julio: 6,
  ago: 7,
  agosto: 7,
  sep: 8,
  sept: 8,
  set: 8,
  septiembre: 8,
  setiembre: 8,
  oct: 9,
  octubre: 9,
  nov: 10,
  noviembre: 10,
  dic: 11,
  diciembre: 11,
};

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Parses common Spanish date strings such as:
 * - "Jueves 31 de Diciembre"
 * - "25 de Diciembre"
 * - "28 dic 2026"
 * - "Martes, 5 ene"
 * - "2027-01-05" or "05/01/2027"
 */
export function parseSpanishDate(raw: string, referenceNow: Date = new Date()): Date | null {
  if (!raw) return null;
  const cleaned = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

  // Check for "hoy" / "mañana" keywords
  const today = startOfDay(referenceNow);
  if (/\bhoy\b/.test(cleaned)) {
    return today;
  }
  if (/\bmanana\b/.test(cleaned)) {
    return new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  }

  // ISO format: YYYY-MM-DD
  const isoMatch = cleaned.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const d = new Date(year, month, day);
    return Number.isNaN(d.getTime()) ? null : startOfDay(d);
  }

  // Numeric format: DD/MM/YYYY or DD/MM
  const slashMatch = cleaned.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (slashMatch) {
    const day = Number(slashMatch[1]);
    const month = Number(slashMatch[2]) - 1;
    let year = slashMatch[3] ? Number(slashMatch[3]) : today.getFullYear();
    if (year < 100) year += 2000;
    const candidate = new Date(year, month, day);
    if (Number.isNaN(candidate.getTime())) return null;
    if (!slashMatch[3]) {
      const diff = Math.round((startOfDay(candidate).getTime() - today.getTime()) / 86400000);
      if (diff < -180) {
        return startOfDay(new Date(year + 1, month, day));
      }
      if (diff > 180) {
        return startOfDay(new Date(year - 1, month, day));
      }
    }
    return startOfDay(candidate);
  }

  // Text format: [weekday] DD [de] MONTH [YYYY]
  const textMatch = cleaned.match(
    /\b(\d{1,2})\s*(?:de\s+)?([a-z]{3,12})\.?(?:\s*(?:de\s+|del\s+)?(\d{4}))?\b/
  );
  if (textMatch) {
    const day = Number(textMatch[1]);
    const monthKey = textMatch[2];
    const month = SPANISH_MONTHS[monthKey];
    if (month === undefined || day < 1 || day > 31) return null;

    const currentYear = today.getFullYear();
    if (textMatch[3]) {
      const year = Number(textMatch[3]);
      return startOfDay(new Date(year, month, day));
    }

    const candidate = startOfDay(new Date(currentYear, month, day));
    const diff = Math.round((candidate.getTime() - today.getTime()) / 86400000);
    // Keep dates within ±180 days in the closest logical year (e.g. "25 de Diciembre" on Jan 1 stays Dec last year, "5 de Enero" on Dec 28 rolls to Jan next year)
    if (diff < -180) {
      return startOfDay(new Date(currentYear + 1, month, day));
    }
    if (diff > 180) {
      return startOfDay(new Date(currentYear - 1, month, day));
    }
    return candidate;
  }

  return null;
}

export function getDiffDaysFromToday(dateStr: string, referenceNow: Date = new Date()): number | null {
  const parsed = parseSpanishDate(dateStr, referenceNow);
  if (!parsed) return null;
  const today = startOfDay(referenceNow);
  return Math.round((parsed.getTime() - today.getTime()) / 86400000);
}

export function formatRelativeDayLabel(diffDays: number | null): string | null {
  if (diffDays === null) return null;
  if (diffDays === 0) return 'Hoy';
  if (diffDays === 1) return 'Mañana';
  if (diffDays > 1 && diffDays <= 30) return `En ${diffDays} días`;
  return null;
}

function getCategoryLabel(cat: EventoItem['categoria']): string {
  if (cat === 'videos') return 'Videos';
  if (cat === 'cumpleanos') return 'Cumpleaños';
  return 'Fotos';
}

/**
 * Returns cultos and eventos ordered with:
 * 1. Today's items (diffDays === 0)
 * 2. Closest upcoming items (diffDays > 0, ascending)
 * 3. Most recent past items (diffDays < 0, descending)
 * 4. Items without a recognizable date
 */
export function buildOrderedUpcomingItems(
  cultos: CultoItem[],
  eventos: EventoItem[],
  referenceNow: Date = new Date()
): UpcomingItem[] {
  const items: UpcomingItem[] = [
    ...cultos.map((culto) => ({
      id: `culto-${culto.id}`,
      kind: 'culto' as const,
      label: 'Culto',
      title: culto.nombre,
      dateText: culto.fecha,
      timeText: culto.hora,
      description:
        culto.partes.length > 0
          ? culto.partes.map((p) => `${p.nombre} (${p.rol})`).join(' · ')
          : 'Programación de culto confirmada.',
      diffDays: getDiffDaysFromToday(culto.fecha, referenceNow),
      culto,
    })),
    ...eventos.map((ev) => ({
      id: `evento-${ev.id}`,
      kind: 'evento' as const,
      label: getCategoryLabel(ev.categoria),
      title: ev.titulo,
      dateText: ev.fecha,
      description: ev.descripcion,
      diffDays: getDiffDaysFromToday(ev.fecha, referenceNow),
      evento: ev,
    })),
  ];

  return items.sort((a, b) => {
    const aDiff = a.diffDays;
    const bDiff = b.diffDays;

    const aRank = aDiff === null ? 3 : aDiff === 0 ? 0 : aDiff > 0 ? 1 : 2;
    const bRank = bDiff === null ? 3 : bDiff === 0 ? 0 : bDiff > 0 ? 1 : 2;
    if (aRank !== bRank) return aRank - bRank;

    if (aRank === 1 && aDiff !== null && bDiff !== null) {
      // Closest upcoming first
      return aDiff - bDiff;
    }
    if (aRank === 2 && aDiff !== null && bDiff !== null) {
      // Most recent past first
      return bDiff - aDiff;
    }
    // Same day or same bucket: cultos slightly ahead of general notices
    if (a.kind !== b.kind) return a.kind === 'culto' ? -1 : 1;
    return 0;
  });
}
