import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recomendar, horasEnFranja, type HourlyWeather } from './recommender.ts';

/** Genera horas consecutivas a partir de las 00:00 del 11-12-2026. */
function dia(cambios: (h: number) => Partial<HourlyWeather>): HourlyWeather[] {
  return Array.from({ length: 24 }, (_, h) => ({
    time: `2026-12-11T${String(h).padStart(2, '0')}:00`,
    apparentTemperature: 18,
    precipitationProbability: 0,
    precipitation: 0,
    windSpeed: 5,
    windGusts: 10,
    uvIndex: 0,
    isDay: h >= 8 && h < 18,
    ...cambios(h),
  }));
}
const franja = { inicio: '2026-12-11T08:00', fin: '2026-12-11T20:00' };
const ids = (r: ReturnType<typeof recomendar>) => r.recomendaciones.map((x) => x.id);

test('filtra solo las horas en que estás fuera', () => {
  const horas = dia(() => ({}));
  assert.equal(horasEnFranja(horas, { inicio: '2026-12-11T08:30', fin: '2026-12-11T10:00' }).length, 2);
  assert.throws(() => recomendar(horas, { inicio: '2026-12-12T08:00', fin: '2026-12-12T09:00' }));
  assert.throws(() => recomendar(horas, { inicio: '2026-12-11T10:00', fin: '2026-12-11T09:00' }));
});

test('el frío de madrugada fuera de la franja no cuenta', () => {
  const horas = dia((h) => ({ apparentTemperature: h < 8 ? -5 : 22 }));
  const r = recomendar(horas, franja);
  assert.equal(r.resumen.sensacionMin, 22);
  assert.ok(!ids(r).includes('abrigo-invierno'));
});

test('un friolero va más abrigado que alguien normal con el mismo tiempo', () => {
  const horas = dia(() => ({ apparentTemperature: 13 }));
  const normal = recomendar(horas, franja);
  const friolero = recomendar(horas, franja, { perfilTermico: 'friolero' });
  const caluroso = recomendar(horas, franja, { perfilTermico: 'caluroso' });
  assert.ok(friolero.nivelAbrigo > normal.nivelAbrigo);
  assert.ok(caluroso.nivelAbrigo < normal.nivelAbrigo);
  assert.ok(ids(friolero).includes('abrigo'));
  assert.match(friolero.recomendaciones.find((x) => x.id === 'abrigo')!.motivo, /para ti, 10 °C/);
});

test('frío intenso: gorro, guantes y bufanda imprescindibles', () => {
  const r = recomendar(dia(() => ({ apparentTemperature: -4 })), franja);
  for (const id of ['gorro', 'guantes', 'bufanda', 'capa-termica']) {
    assert.equal(r.recomendaciones.find((x) => x.id === id)?.prioridad, 'imprescindible', id);
  }
});

test('lluvia probable: paraguas imprescindible con la hora en el motivo', () => {
  const r = recomendar(dia((h) => ({ precipitationProbability: h === 18 ? 80 : 10, precipitation: h === 18 ? 0.6 : 0 })), franja);
  const p = r.recomendaciones.find((x) => x.id === 'paraguas');
  assert.equal(p?.prioridad, 'imprescindible');
  assert.match(p!.motivo, /80 % de lluvia a las 18:00/);
  assert.match(r.titular, /lluvia por la tarde/);
});

test('lluvia posible: paraguas plegable opcional', () => {
  const r = recomendar(dia(() => ({ precipitationProbability: 40 })), franja);
  assert.equal(r.recomendaciones.find((x) => x.id === 'paraguas')?.prioridad, 'opcional');
});

test('lluvia con rachas fuertes: chubasquero en vez de paraguas', () => {
  const r = recomendar(dia(() => ({ precipitationProbability: 90, precipitation: 1, windGusts: 55, windSpeed: 30 })), franja);
  assert.ok(ids(r).includes('chubasquero'));
  assert.ok(!ids(r).includes('paraguas'));
  assert.ok(!ids(r).includes('cortavientos'));
});

test('mucha lluvia acumulada: calzado impermeable sustituye a las zapatillas', () => {
  const r = recomendar(dia(() => ({ precipitationProbability: 90, precipitation: 0.5 })), franja);
  assert.ok(ids(r).includes('calzado-impermeable'));
  assert.ok(!ids(r).includes('zapatillas'));

  const frio = recomendar(dia(() => ({ apparentTemperature: 2, precipitationProbability: 90, precipitation: 0.5 })), franja);
  assert.ok(!ids(frio).includes('botas'));
  assert.equal(frio.recomendaciones.find((x) => x.id === 'calzado-impermeable')?.nombre, 'Botas impermeables');
});

test('en bici: chubasquero, más abrigo y guantes', () => {
  const horas = dia(() => ({ apparentTemperature: 12, precipitationProbability: 70 }));
  const andando = recomendar(horas, franja);
  const bici = recomendar(horas, franja, { desplazamiento: 'bici' });
  assert.ok(bici.nivelAbrigo > andando.nivelAbrigo);
  assert.ok(ids(bici).includes('chubasquero'));
  assert.ok(ids(bici).includes('guantes'));
});

test('viento sin lluvia: cortavientos y aviso si las rachas son muy fuertes', () => {
  const r = recomendar(dia(() => ({ windSpeed: 35, windGusts: 75 })), franja);
  assert.ok(ids(r).includes('cortavientos'));
  assert.ok(r.avisos.some((a) => a.includes('Rachas muy fuertes')));
});

test('UV alto: gafas, crema SPF 50 y gorra; el UV de noche no cuenta', () => {
  const r = recomendar(dia((h) => ({ uvIndex: h === 13 ? 7 : 2 })), franja);
  assert.ok(ids(r).includes('gafas-sol'));
  assert.ok(ids(r).includes('gorra'));
  assert.equal(r.recomendaciones.find((x) => x.id === 'crema-solar')?.nombre, 'Crema solar SPF 50');

  const noche = recomendar(dia(() => ({ uvIndex: 9, isDay: false })), franja);
  assert.ok(!ids(noche).includes('gafas-sol'));
});

test('piel sensible baja el umbral de UV', () => {
  const horas = dia(() => ({ uvIndex: 2 }));
  assert.ok(!ids(recomendar(horas, franja)).includes('crema-solar'));
  assert.ok(ids(recomendar(horas, franja, { pielSensible: true })).includes('crema-solar'));
});

test('gran oscilación térmica: ir por capas', () => {
  const r = recomendar(dia((h) => ({ apparentTemperature: h < 11 ? 8 : 24 })), franja);
  assert.ok(ids(r).includes('capas'));
  assert.ok(ids(r).includes('abrigo'));
  assert.ok(ids(r).includes('camiseta'));
});

test('calor: agua y aviso; imprescindibles primero', () => {
  const r = recomendar(dia(() => ({ apparentTemperature: 37, uvIndex: 9 })), franja);
  assert.ok(ids(r).includes('agua'));
  assert.ok(r.avisos.some((a) => a.includes('Calor intenso')));
  const prios = r.recomendaciones.map((x) => x.prioridad);
  assert.deepEqual(prios, [...prios].sort((a, b) => ['imprescindible', 'recomendado', 'opcional'].indexOf(a) - ['imprescindible', 'recomendado', 'opcional'].indexOf(b)));
  assert.match(r.titular, /^Mucho calor: camiseta ligera/);
});

test('descripción: manga larga, jersey y chaquetón con frío; tejidos con humedad alta', () => {
  const r = recomendar(dia(() => ({ apparentTemperature: 7, humidity: 88 })), franja);
  assert.equal(r.conjunto.parteArriba, 'una camiseta de manga larga');
  assert.equal(r.conjunto.capaMedia, 'un jersey grueso');
  assert.match(r.conjunto.capaExterior!, /chaquetón/);
  assert.match(r.conjunto.tejidos!, /88 %.*lana/);
  assert.match(r.descripcion, /^Entre las 08:00 y las 20:00 vas a notar frío/);
  assert.match(r.descripcion, /Ponte una camiseta de manga larga, encima un jersey grueso y, por fuera, un chaquetón/);
});

test('descripción: manga corta sin capas con calor; bochorno con humedad', () => {
  const r = recomendar(dia(() => ({ apparentTemperature: 24, humidity: 75 })), franja);
  assert.equal(r.conjunto.parteArriba, 'una camiseta de manga corta');
  assert.equal(r.conjunto.capaMedia, null);
  assert.equal(r.conjunto.capaExterior, null);
  assert.match(r.conjunto.tejidos!, /bochorno/);
});

test('descripción: sin humedad en la previsión no da consejo de tejidos', () => {
  const r = recomendar(dia(() => ({ apparentTemperature: 7 })), franja);
  assert.equal(r.resumen.humedadMedia, undefined);
  assert.equal(r.conjunto.tejidos, null);
});

test('descripción: lluvia con viento pone chubasquero fuera y calzado impermeable', () => {
  const r = recomendar(dia(() => ({ apparentTemperature: 13, precipitationProbability: 90, precipitation: 0.5, windGusts: 50 })), franja);
  assert.match(r.conjunto.capaExterior!, /chubasquero/);
  assert.match(r.conjunto.calzado, /impermeable/);
  assert.match(r.descripcion, /rachas de viento de 50 km\/h/);
});

test('descripción: si sube la temperatura dice qué quitarse', () => {
  const r = recomendar(dia((h) => ({ apparentTemperature: h < 11 ? 9 : 23 })), franja);
  assert.match(r.descripcion, /Hacia las 11:00 .*podrás quitarte el chaquetón o abrigo y el jersey grueso/);
});

test('clima y tiempo describen solo el tiempo, sin prendas', () => {
  const r = recomendar(dia(() => ({ apparentTemperature: 7, humidity: 88 })), franja);
  assert.ok(!r.clima.includes(':'));
  assert.ok(r.titular.startsWith(r.clima));
  assert.match(r.tiempo, /^Entre las 08:00 y las 20:00 vas a notar frío/);
  assert.match(r.tiempo, /Humedad media del 88 %, así que el frío calará más\./);
  assert.doesNotMatch(r.tiempo, /Ponte|abrigo|jersey|No olvides/);
});

test('sin estilo elegido se recomienda ropa arreglada', () => {
  const horas = dia(() => ({ apparentTemperature: 7 }));
  assert.deepEqual(recomendar(horas, franja), recomendar(horas, franja, { estilo: 'arreglado' }));
});

test('deportivo: cambia la ropa en todos los niveles, pero no el nivel ni el texto del tiempo', () => {
  for (const t of [30, 23, 18, 13, 7, 2, -4]) {
    const horas = dia(() => ({ apparentTemperature: t, humidity: 85 }));
    const arreglado = recomendar(horas, franja);
    const deportivo = recomendar(horas, franja, { estilo: 'deportivo' });
    assert.equal(deportivo.nivelAbrigo, arreglado.nivelAbrigo);
    assert.equal(deportivo.tiempo, arreglado.tiempo);
    assert.equal(deportivo.clima, arreglado.clima);
    const ropa = deportivo.recomendaciones.filter((x) => x.categoria === 'ropa').flatMap((x) => [x.nombre, ...(x.alternativas ?? [])]).join(', ');
    assert.doesNotMatch(`${ropa} ${deportivo.descripcion}`, /jersey|camisa\b|vaquero|chaquetón|abrigo\b|lino|lana/i, `${t} °C`);
    assert.equal(deportivo.recomendaciones.filter((x) => x.categoria === 'calzado').length, 1, `${t} °C`);
  }
});

test('deportivo con lluvia: chaqueta ligera y buen agarre, nunca paraguas', () => {
  for (const t of [30, 13, 2]) {
    const r = recomendar(dia(() => ({ apparentTemperature: t, precipitationProbability: 90, precipitation: 0.5 })), franja, { estilo: 'deportivo' });
    assert.deepEqual(r.recomendaciones.filter((x) => x.categoria === 'calzado').map((x) => x.nombre), ['Zapatillas con buen agarre']);
    assert.ok(!ids(r).includes('paraguas'));
    assert.ok(!ids(r).includes('cortavientos'), 'una sola chaqueta');
    assert.equal(r.recomendaciones.find((x) => x.id === 'chubasquero')?.prioridad, t > 15 ? 'opcional' : 'recomendado');
  }
});

test('deportivo: pocas capas, como los corredores', () => {
  const en = (t: number) => recomendar(dia(() => ({ apparentTemperature: t })), franja, { estilo: 'deportivo' });
  for (const t of [30, 20, 12, 7]) {
    assert.equal(en(t).conjunto.capaMedia, null, `${t} °C`);
    assert.equal(en(t).conjunto.capaExterior, null, `${t} °C`);
  }
  assert.ok(ids(en(12)).includes('pantalon-corto'));
  assert.equal(en(12).conjunto.manga, 'corta');
  for (const t of [30, 12, 7, 2, -4, -15]) {
    assert.ok(!ids(en(t)).some((id) => ['abrigo', 'abrigo-invierno', 'chaqueta-entretiempo'].includes(id)), `${t} °C`);
  }
  assert.ok(en(-20).avisos.some((a) => a.includes('a cubierto')));
});

test('deportivo: cuenta la sensación media, no la hora más fría', () => {
  const r = recomendar(dia((h) => ({ apparentTemperature: h === 8 ? 4 : 13 })), franja, { estilo: 'deportivo' });
  assert.ok(ids(r).includes('camiseta'));
  assert.ok(!ids(r).includes('capas'));
});

test('manga corta, larga o enguatada según el frío, en los dos estilos', () => {
  const casos = {
    arreglado: [[30, 'corta'], [23, 'corta'], [18, 'larga'], [13, 'larga'], [7, 'larga'], [2, 'enguatada'], [-4, 'enguatada']],
    deportivo: [[30, 'corta'], [23, 'corta'], [18, 'corta'], [13, 'corta'], [7, 'larga'], [2, 'larga'], [-4, 'enguatada']],
  } as const;
  const interiores = ['camiseta-ligera', 'camiseta', 'manga-larga', 'capa-termica'];
  for (const estilo of ['arreglado', 'deportivo'] as const) {
    for (const [t, manga] of casos[estilo]) {
      const r = recomendar(dia(() => ({ apparentTemperature: t })), franja, { estilo });
      assert.equal(r.conjunto.manga, manga, `${estilo} ${t} °C`);
      const interior = r.recomendaciones.filter((x) => interiores.includes(x.id));
      assert.equal(interior.length, 1, `${estilo} ${t} °C`);
      assert.equal(r.recomendaciones[0], interior[0], 'la camiseta va la primera');
      assert.match([interior[0].nombre, ...(interior[0].alternativas ?? [])].join(' '), new RegExp(manga, 'i'), `${estilo} ${t} °C`);
    }
  }
});

test('si luego hace calor, manga corta debajo en vez de larga', () => {
  const r = recomendar(dia((h) => ({ apparentTemperature: h < 11 ? 8 : 24 })), franja);
  assert.ok(ids(r).includes('camiseta'));
  assert.ok(!ids(r).includes('manga-larga'));
  assert.equal(r.conjunto.manga, 'corta');
  assert.match(r.descripcion, /Ponte una camiseta de manga corta/);
});

test('jerseys y sudaderas como alternativas cuando hace fresco o frío', () => {
  for (const t of [13, 7, 2]) {
    const capa = recomendar(dia(() => ({ apparentTemperature: t })), franja).recomendaciones.find((x) => x.id === 'jersey');
    assert.match(capa!.nombre, /jersey/i);
    assert.ok(capa!.alternativas!.some((a) => /sudadera/i.test(a)), `${t} °C`);
  }
});
