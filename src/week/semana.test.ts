import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { DailyPoint, HourlyPoint } from '../weather/types.ts'
import { barraTemperatura, diasDeLaSemana, fiabilidad, horaActual, horasDelDia, nombreDia } from './semana.ts'

const dia = (date: string, tempMin = 5, tempMax = 15, confidence = 1) => ({ date, tempMin, tempMax, confidence }) as DailyPoint
const hora = (time: string, modelCount = 4) => ({ time, modelCount }) as HourlyPoint

test('la hora actual es la del lugar, también al cruzar de año', () => {
  assert.equal(horaActual({ utcOffsetSeconds: 3600 }, Date.parse('2026-12-31T23:30:00Z')), '2027-01-01T00:00')
})

test('muestra siete días desde hoy y descarta los pasados', () => {
  const daily = Array.from({ length: 9 }, (_, i) => dia(`2027-01-0${i + 1}`))
  const semana = diasDeLaSemana(daily, '2027-01-02')
  assert.equal(semana.length, 7)
  assert.equal(semana[0].date, '2027-01-02')
})

test('nombra los días', () => {
  assert.equal(nombreDia('2027-01-01', '2027-01-01'), 'Hoy')
  assert.equal(nombreDia('2027-01-01', '2026-12-31'), 'Mañana')
  assert.equal(nombreDia('2027-01-04', '2027-01-01'), 'Lunes')
})

test('hoy solo enseña las horas que quedan', () => {
  const horas = [hora('2027-01-01T09:00'), hora('2027-01-01T10:00'), hora('2027-01-02T00:00')]
  assert.deepEqual(horasDelDia(horas, '2027-01-01', '2027-01-01T10:00').map((h) => h.time), ['2027-01-01T10:00'])
})

test('la barra se sitúa en el rango de la semana, aunque todos los días sean iguales', () => {
  const semana = [dia('a', 0, 10), dia('b', 5, 20)]
  assert.deepEqual(barraTemperatura(semana[0], semana), { left: 0, right: 50 })
  assert.deepEqual(barraTemperatura(dia('c', 5, 5), [dia('c', 5, 5)]), { left: 0, right: 0 })
})

test('sin varios modelos no se afirma ninguna fiabilidad', () => {
  const d = dia('2027-01-01', 5, 15, 0.6)
  assert.equal(fiabilidad(d, [hora('2027-01-01T10:00')]), 'Media')
  assert.equal(fiabilidad(d, [hora('2027-01-01T10:00', 1)]), null)
})
