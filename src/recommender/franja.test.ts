import { test } from 'node:test'
import assert from 'node:assert/strict'
import { construirFranja, sumarDias } from './franja.ts'

test('franja de hoy normal', () => {
  assert.deepEqual(construirFranja('2026-12-11T07:20', 0, 8, 20), { inicio: '2026-12-11T08:00', fin: '2026-12-11T20:00' })
})

test('si ya has salido, empieza en la hora actual', () => {
  assert.deepEqual(construirFranja('2026-12-11T14:37', 0, 8, 20), { inicio: '2026-12-11T14:00', fin: '2026-12-11T20:00' })
})

test('si la vuelta de hoy ya pasó, no hay franja', () => {
  assert.equal(construirFranja('2026-12-11T21:05', 0, 8, 20), null)
})

test('mañana y franjas que cruzan la medianoche', () => {
  assert.deepEqual(construirFranja('2026-12-31T21:05', 1, 8, 20), { inicio: '2027-01-01T08:00', fin: '2027-01-01T20:00' })
  assert.deepEqual(construirFranja('2026-12-11T10:00', 0, 21, 2), { inicio: '2026-12-11T21:00', fin: '2026-12-12T02:00' })
  assert.equal(sumarDias('2028-02-28', 1), '2028-02-29')
})
