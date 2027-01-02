import test from 'node:test';
import assert from 'node:assert/strict';
import type { CultoItem, EventoItem } from '../types';
import {
  buildOrderedUpcomingItems,
  formatRelativeDayLabel,
  getDiffDaysFromToday,
  parseSpanishDate,
  sortCultosByEarliest,
  sortEventosByMostRecent,
} from './dateSort';

const REF_TODAY = new Date(2027, 0, 1, 12, 0, 0); // 2027-01-01

function makeEvento(id: string, fecha: string, categoria: EventoItem['categoria'] = 'fotos'): EventoItem {
  return {
    id,
    categoria,
    titulo: `Evento ${id}`,
    fecha,
    descripcion: `Descripción ${id}`,
    mediaSrc: '',
  };
}

function makeCulto(id: string, fecha: string, hora = '8:00 PM'): CultoItem {
  return {
    id,
    nombre: `Culto ${id}`,
    fecha,
    hora,
    partes: [],
  };
}

test('parseSpanishDate handles Spanish text, accents, weekdays, ISO, slash, and relative words', () => {
  const jan1 = parseSpanishDate('Viernes 1 de enero', REF_TODAY);
  assert.deepEqual(jan1, new Date(2027, 0, 1));

  const dec25 = parseSpanishDate('25 de diciembre', REF_TODAY);
  assert.deepEqual(dec25, new Date(2026, 11, 25));

  const dec28Ref = new Date(2026, 11, 28, 12, 0, 0);
  const jan5 = parseSpanishDate('Martes, 5 de enero', dec28Ref);
  assert.deepEqual(jan5, new Date(2027, 0, 5));

  assert.deepEqual(parseSpanishDate('2027-02-14', REF_TODAY), new Date(2027, 1, 14));
  assert.deepEqual(parseSpanishDate('03/01/2027', REF_TODAY), new Date(2027, 0, 3));
  assert.deepEqual(parseSpanishDate('hoy', REF_TODAY), new Date(2027, 0, 1));
  assert.deepEqual(parseSpanishDate('mañana', REF_TODAY), new Date(2027, 0, 2));
});

test('parseSpanishDate rejects invalid or rolled-over calendar dates', () => {
  assert.equal(parseSpanishDate('sin fecha', REF_TODAY), null);
  assert.equal(parseSpanishDate('', REF_TODAY), null);
  assert.equal(parseSpanishDate('31 de febrero', REF_TODAY), null);
  assert.equal(parseSpanishDate('2027-02-30', REF_TODAY), null);
  assert.equal(parseSpanishDate('32/01/2027', REF_TODAY), null);
});

test('sortEventosByMostRecent orders all eventos descending with undated items last', () => {
  const eventos = [
    makeEvento('old', '24 dic 2026'),
    makeEvento('nodate1', 'Próximamente'),
    makeEvento('mid', '27 dic 2026'),
    makeEvento('today', 'Viernes 1 de enero'),
    makeEvento('same-day-first', '28 dic 2026'),
    makeEvento('future', '10 de enero'),
    makeEvento('same-day-second', '28 dic 2026'),
    makeEvento('nodate2', ''),
    makeEvento('dec25', '25 de diciembre'),
  ];

  const sorted = sortEventosByMostRecent(eventos, REF_TODAY);
  assert.deepEqual(
    sorted.map((e) => e.id),
    [
      'future',
      'today',
      'same-day-first',
      'same-day-second',
      'mid',
      'dec25',
      'old',
      'nodate1',
      'nodate2',
    ]
  );
});

test('buildOrderedUpcomingItems includes only today and future items sorted ascending', () => {
  const cultos = [
    makeCulto('past-culto', 'Jueves, 31 dic'),
    makeCulto('future-5', '6 de enero'),
    makeCulto('today-culto', 'Viernes 1 de enero', '8:00 AM'),
    makeCulto('future-2', 'Domingo, 3 ene'),
    makeCulto('future-7', '8 de enero'),
    makeCulto('future-10', '11 de enero'),
    makeCulto('nodate-culto', 'Por confirmar'),
  ];
  const eventos = [
    makeEvento('past-ev', '25 de diciembre'),
    makeEvento('today-ev', '1 de enero'),
    makeEvento('tomorrow-ev', '2 de enero'),
    makeEvento('future-4', '5 de enero'),
    makeEvento('nodate-ev', 'Sin fecha'),
  ];

  const upcoming = buildOrderedUpcomingItems(cultos, eventos, REF_TODAY);
  assert.deepEqual(
    upcoming.map((item) => item.id),
    [
      'culto-today-culto',
      'evento-today-ev',
      'evento-tomorrow-ev',
      'culto-future-2',
      'evento-future-4',
      'culto-future-5',
      'culto-future-7',
      'culto-future-10',
    ]
  );
  assert.equal(upcoming.every((item) => item.diffDays !== null && item.diffDays >= 0), true);
});

test('buildOrderedUpcomingItems returns empty array when all items are in the past', () => {
  const cultos = [makeCulto('c1', '29 dic 2026')];
  const eventos = [makeEvento('e1', '25 de diciembre')];
  assert.deepEqual(buildOrderedUpcomingItems(cultos, eventos, REF_TODAY), []);
});

test('getDiffDaysFromToday and formatRelativeDayLabel produce accurate values', () => {
  assert.equal(getDiffDaysFromToday('1 de enero', REF_TODAY), 0);
  assert.equal(getDiffDaysFromToday('2 de enero', REF_TODAY), 1);
  assert.equal(getDiffDaysFromToday('25 de diciembre', REF_TODAY), -7);
  assert.equal(formatRelativeDayLabel(0), 'Hoy');
  assert.equal(formatRelativeDayLabel(1), 'Mañana');
  assert.equal(formatRelativeDayLabel(5), 'En 5 días');
  assert.equal(formatRelativeDayLabel(-1), null);
  assert.equal(formatRelativeDayLabel(null), null);
});

test('sortCultosByEarliest orders cultos ascending (day 1 before day 10) with undated items last', () => {
  const cultos = [
    makeCulto('day10', '10 de enero de 2027'),
    makeCulto('nodate1', 'Por definir'),
    makeCulto('day3', 'Domingo 3 de enero del 2027'),
    makeCulto('dec29', 'Martes 29 de diciembre del 2026'),
    makeCulto('day1-a', 'Viernes 1 de enero de 2027'),
    makeCulto('day2', 'sabado 2 de enero de 2027'),
    makeCulto('day1-b', '1 de enero del 2027'),
    makeCulto('nodate2', ''),
  ];

  const sorted = sortCultosByEarliest(cultos, REF_TODAY);
  assert.deepEqual(
    sorted.map((c) => c.id),
    ['dec29', 'day1-a', 'day1-b', 'day2', 'day3', 'day10', 'nodate1', 'nodate2']
  );
});
