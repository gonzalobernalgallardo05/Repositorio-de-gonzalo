/**
 * Recomendador de "qué llevar" según el tiempo de las horas en que vas a estar fuera.
 *
 * Módulo puro: no hace peticiones ni depende de React. Recibe las horas de la previsión
 * (mismo formato que `hourly` de src/weather/types.ts, unidades °C, mm, km/h) y devuelve
 * una lista de prendas y accesorios con su motivo.
 *
 * Las suposiciones (umbrales, ajustes por perfil…) están marcadas con [SUPOSICIÓN] y
 * reunidas en `UMBRALES` para poder afinarlas sin tocar la lógica.
 */

import { CAPAS_DEPORTIVAS, ROPA_DEPORTIVA_POR_NIVEL } from './ropaDeportiva.ts';

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

/** Una hora de previsión. Compatible con `hourly[]` de la capa de Open-Meteo. */
export interface HourlyWeather {
  /** Hora local ISO sin zona, como la devuelve Open-Meteo con timezone=auto: "2026-12-11T18:00". */
  time: string;
  temperature?: number;
  /** Sensación térmica en °C. */
  apparentTemperature: number;
  /** Probabilidad de precipitación, 0–100. */
  precipitationProbability: number;
  /** Precipitación prevista en esa hora, mm. */
  precipitation: number;
  /** km/h */
  windSpeed: number;
  /** Rachas, km/h */
  windGusts: number;
  uvIndex: number;
  isDay: boolean;
  weatherCode?: number;
  /** Humedad relativa, 0–100. Opcional. */
  humidity?: number;
}

export type PerfilTermico = 'friolero' | 'normal' | 'caluroso';
export type Desplazamiento = 'andando' | 'bici' | 'transporte' | 'coche';
/** Cómo quieres ir vestido. */
export type Estilo = 'arreglado' | 'deportivo';

export interface Preferencias {
  /** Ropa arreglada o para hacer deporte. Por defecto 'arreglado'. */
  estilo?: Estilo;
  /** Cómo sientes el frío. Por defecto 'normal'. */
  perfilTermico?: PerfilTermico;
  /** Cómo te mueves estando fuera. Por defecto 'andando'. */
  desplazamiento?: Desplazamiento;
  /** Piel sensible al sol: baja los umbrales de UV. */
  pielSensible?: boolean;
  /** Prefieres chubasquero a paraguas aunque no haga viento. */
  prefiereChubasquero?: boolean;
}

export interface FranjaFuera {
  /** Inicio, hora local ISO: "2026-12-11T08:00" (o con zona, si las horas también la llevan). */
  inicio: string;
  /** Fin, hora local ISO. Debe ser posterior al inicio. */
  fin: string;
}

export type Categoria = 'ropa' | 'calzado' | 'accesorio' | 'cuidado';
export type Prioridad = 'imprescindible' | 'recomendado' | 'opcional';

export interface Recomendacion {
  id: string;
  nombre: string;
  emoji: string;
  categoria: Categoria;
  prioridad: Prioridad;
  /** Otras prendas que hacen el mismo papel: eliges una, no se suman. */
  alternativas?: string[];
  /** Explicación corta para la interfaz: "70 % de lluvia a las 18:00". */
  motivo: string;
}

export interface ResumenFranja {
  horas: number;
  /** Sensación térmica real (sin ajustar por perfil). */
  sensacionMin: number;
  sensacionMax: number;
  /** Sensación ajustada a tu perfil y desplazamiento: es la que decide la ropa. */
  sensacionPercibidaMin: number;
  sensacionPercibidaMax: number;
  probLluviaMax: number;
  horaProbLluviaMax: string;
  lluviaTotalMm: number;
  vientoMax: number;
  rachaMax: number;
  horaRachaMax: string;
  uvMax: number;
  horaUvMax: string;
  /** Humedad relativa media de la franja (undefined si la previsión no la trae). */
  humedadMedia?: number;
}

export interface ResultadoRecomendacion {
  /** Frase para la cabecera: "Fresco y con lluvia por la tarde: abrigo y paraguas". */
  titular: string;
  /** Nivel de abrigo 0 (muy calor) – 6 (frío extremo), útil para ilustraciones o colores. */
  nivelAbrigo: number;
  recomendaciones: Recomendacion[];
  avisos: string[];
  resumen: ResumenFranja;
  /** Conjunto recomendado por capas, de dentro a fuera. */
  conjunto: Conjunto;
  /** Descripción en texto de qué ponerte, lista para mostrar. */
  descripcion: string;
  /** Titular solo con el tiempo, sin prendas: "Frío con lluvia por la tarde". */
  clima: string;
  /** Texto solo sobre el tiempo de la franja, sin decir qué ponerte (la ropa va en las tarjetas). */
  tiempo: string;
}

export type Manga = 'corta' | 'larga' | 'enguatada';

/** Qué ponerte, prenda a prenda. `null` = esa capa no hace falta. */
export interface Conjunto {
  /** Lo que va pegado al cuerpo: "camiseta de manga corta", "camiseta térmica"… */
  parteArriba: string;
  /** Manga de la prenda interior. 'enguatada' = manga larga afelpada por dentro, para mucho frío. */
  manga: Manga;
  /** Jersey, sudadera, forro polar… */
  capaMedia: string | null;
  /** Chaqueta, cazadora, chaquetón, plumas, chubasquero… */
  capaExterior: string | null;
  parteAbajo: string;
  calzado: string;
  /** Paraguas, bufanda, gafas de sol… (sale de las recomendaciones). */
  complementos: string[];
  /** Consejo de tejidos según humedad y temperatura, si aplica. */
  tejidos: string | null;
}

// ---------------------------------------------------------------------------
// Umbrales (todas son suposiciones razonables, ajustables)
// ---------------------------------------------------------------------------

export const UMBRALES = {
  /** [SUPOSICIÓN] Un friolero siente ~3 °C menos; un caluroso ~3 °C más. */
  ajustePerfil: { friolero: -3, normal: 0, caluroso: 3 } as Record<PerfilTermico, number>,
  /** [SUPOSICIÓN] En bici el viento relativo enfría ~3 °C más; andando, ~0. */
  ajusteDesplazamiento: { andando: 0, bici: -3, transporte: 0, coche: 1 } as Record<Desplazamiento, number>,
  /**
   * [SUPOSICIÓN] Bandas de sensación percibida (°C) → nivel de abrigo.
   * Se usa la sensación mínima de la franja, porque la ropa se lleva puesta todo el rato.
   */
  bandas: [
    { desde: 27, nivel: 0 },
    { desde: 21, nivel: 1 },
    { desde: 16, nivel: 2 },
    { desde: 11, nivel: 3 },
    { desde: 5, nivel: 4 },
    { desde: 0, nivel: 5 },
    { desde: -Infinity, nivel: 6 },
  ],
  /**
   * Bandas del estilo deportivo, según la sensación media de la franja. Ya cuentan con que al moverte
   * entras en calor: salen de guías para corredores (fuentes en ropaDeportiva.ts).
   */
  bandasDeporte: [
    { desde: 25, nivel: 0 },
    { desde: 15, nivel: 1 },
    { desde: 10, nivel: 2 },
    { desde: 5, nivel: 3 },
    { desde: 0, nivel: 4 },
    { desde: -10, nivel: 5 },
    { desde: -Infinity, nivel: 6 },
  ],
  /** Por debajo de esta sensación, Mayo Clinic aconseja entrenar a cubierto. */
  deporteACubierto: -18,
  /** [SUPOSICIÓN] Si la sensación varía 8 °C o más, conviene ir por capas. */
  oscilacionCapas: 8,
  lluvia: {
    /** [SUPOSICIÓN] ≥ 60 % o ≥ 1 mm en la franja: paraguas imprescindible. */
    probSegura: 60,
    mmSegura: 1,
    /** [SUPOSICIÓN] 30–59 %: paraguas plegable por si acaso. */
    probPosible: 30,
    /** [SUPOSICIÓN] ≥ 3 mm acumulados: calzado impermeable. */
    mmCalzado: 3,
  },
  viento: {
    /** [SUPOSICIÓN] Rachas ≥ 40 km/h: el paraguas se da la vuelta, mejor chubasquero. */
    rachaSinParaguas: 40,
    /** [SUPOSICIÓN] Viento medio ≥ 25 km/h o rachas ≥ 50: cortavientos. */
    vientoCortavientos: 25,
    rachaCortavientos: 50,
    /** [SUPOSICIÓN] Rachas ≥ 70 km/h: aviso de precaución. */
    rachaAviso: 70,
  },
  uv: {
    /** Escala OMS: 3 moderado, 6 alto, 8 muy alto, 11 extremo. */
    gafas: 3,
    crema: 3,
    gorra: 6,
    sombra: 8,
    /** [SUPOSICIÓN] Piel sensible: todos los umbrales bajan 1 punto. */
    ajustePielSensible: -1,
  },
  calor: {
    /** [SUPOSICIÓN] Sensación percibida ≥ 30 °C: agua y ropa clara. */
    agua: 30,
    aviso: 35,
  },
};

// ---------------------------------------------------------------------------
// Utilidades de tiempo
// ---------------------------------------------------------------------------

const HORA_MS = 3_600_000;

/** Interpreta horas sin zona como "naive" (se comparan entre sí, no con la hora del sistema). */
function aMs(iso: string): number {
  const tieneZona = /([zZ]|[+-]\d{2}:?\d{2})$/.test(iso);
  const ms = Date.parse(tieneZona ? iso : `${iso.length === 16 ? `${iso}:00` : iso}Z`);
  if (Number.isNaN(ms)) throw new Error(`Hora no válida: "${iso}"`);
  return ms;
}

/** Número con coma decimal para los textos en español. */
function es(n: number): string {
  return String(n).replace('.', ',');
}

function hhmm(iso: string): string {
  const m = iso.match(/T(\d{2}:\d{2})/);
  return m ? m[1] : iso;
}

/** Horas cuya hora [t, t+1h) se solapa con la franja [inicio, fin). */
export function horasEnFranja(horas: HourlyWeather[], franja: FranjaFuera): HourlyWeather[] {
  const ini = aMs(franja.inicio);
  const fin = aMs(franja.fin);
  if (fin <= ini) throw new Error('La franja debe terminar después de empezar.');
  return horas.filter((h) => {
    const t = aMs(h.time);
    return t < fin && t + HORA_MS > ini;
  });
}

// ---------------------------------------------------------------------------
// Motor
// ---------------------------------------------------------------------------

function redondear(n: number, decimales = 1): number {
  const f = 10 ** decimales;
  return Math.round(n * f) / f;
}

function maxPor<T>(xs: T[], f: (x: T) => number): T {
  return xs.reduce((a, b) => (f(b) > f(a) ? b : a));
}

function nivelPorSensacion(t: number, bandas = UMBRALES.bandas): number {
  return bandas.find((b) => t >= b.desde)!.nivel;
}

const ROPA_POR_NIVEL: Record<number, Omit<Recomendacion, 'motivo'>[]> = {
  0: [
    { id: 'camiseta-ligera', nombre: 'Camiseta ligera de manga corta', emoji: '👕', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Tirantes', 'Camisa de lino', 'Polo'] },
    { id: 'pantalon-corto', nombre: 'Pantalón corto, falda o vestido', emoji: '🩳', categoria: 'ropa', prioridad: 'recomendado' },
    { id: 'calzado-transpirable', nombre: 'Calzado transpirable o sandalias', emoji: '🩴', categoria: 'calzado', prioridad: 'recomendado' },
  ],
  1: [
    { id: 'camiseta', nombre: 'Camiseta de manga corta', emoji: '👕', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Polo', 'Camisa de manga corta', 'Blusa'] },
    { id: 'pantalon-ligero', nombre: 'Pantalón ligero o corto', emoji: '👖', categoria: 'ropa', prioridad: 'recomendado' },
    { id: 'zapatillas', nombre: 'Zapatillas', emoji: '👟', categoria: 'calzado', prioridad: 'recomendado' },
  ],
  2: [
    { id: 'manga-larga', nombre: 'Camiseta de manga larga', emoji: '👕', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Camisa', 'Blusa'] },
    { id: 'chaqueta-fina', nombre: 'Chaqueta fina', emoji: '🧥', categoria: 'ropa', prioridad: 'recomendado', alternativas: ['Jersey fino', 'Cárdigan', 'Sudadera ligera', 'Americana'] },
    { id: 'pantalon-largo', nombre: 'Pantalón largo', emoji: '👖', categoria: 'ropa', prioridad: 'recomendado', alternativas: ['Vaquero', 'Chino'] },
    { id: 'zapatillas', nombre: 'Zapatillas', emoji: '👟', categoria: 'calzado', prioridad: 'recomendado' },
  ],
  3: [
    { id: 'manga-larga', nombre: 'Camiseta de manga larga', emoji: '👕', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Camisa'] },
    { id: 'jersey', nombre: 'Jersey de punto', emoji: '🧶', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Sudadera lisa', 'Cárdigan', 'Jersey de pico'] },
    { id: 'chaqueta-entretiempo', nombre: 'Chaqueta de entretiempo', emoji: '🧥', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Cazadora', 'Gabardina', 'Chaleco acolchado'] },
    { id: 'pantalon-largo', nombre: 'Pantalón largo', emoji: '👖', categoria: 'ropa', prioridad: 'recomendado', alternativas: ['Vaquero', 'Chino'] },
    { id: 'calzado-cerrado', nombre: 'Calzado cerrado', emoji: '👞', categoria: 'calzado', prioridad: 'recomendado' },
  ],
  4: [
    { id: 'manga-larga', nombre: 'Camiseta de manga larga', emoji: '👕', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Camisa gruesa'] },
    { id: 'jersey', nombre: 'Jersey grueso', emoji: '🧶', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Jersey de cuello alto', 'Sudadera gruesa'] },
    { id: 'abrigo', nombre: 'Abrigo', emoji: '🧥', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Chaquetón', 'Parka'] },
    { id: 'pantalon-largo', nombre: 'Pantalón largo', emoji: '👖', categoria: 'ropa', prioridad: 'recomendado', alternativas: ['Vaquero', 'Pantalón de pana'] },
    { id: 'bufanda', nombre: 'Bufanda', emoji: '🧣', categoria: 'accesorio', prioridad: 'opcional' },
    { id: 'calzado-cerrado', nombre: 'Calzado cerrado', emoji: '👞', categoria: 'calzado', prioridad: 'recomendado', alternativas: ['Botines'] },
  ],
  5: [
    { id: 'capa-termica', nombre: 'Camiseta enguatada', emoji: '👕', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Camiseta térmica'] },
    { id: 'jersey', nombre: 'Jersey grueso', emoji: '🧶', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Jersey de cuello alto', 'Jersey de lana', 'Sudadera forrada'] },
    { id: 'abrigo-invierno', nombre: 'Abrigo de invierno o plumas', emoji: '🧥', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Parka forrada'] },
    { id: 'pantalon-largo', nombre: 'Pantalón grueso', emoji: '👖', categoria: 'ropa', prioridad: 'recomendado', alternativas: ['Pantalón de pana', 'Vaquero forrado'] },
    { id: 'bufanda', nombre: 'Bufanda', emoji: '🧣', categoria: 'accesorio', prioridad: 'recomendado' },
    { id: 'guantes', nombre: 'Guantes', emoji: '🧤', categoria: 'accesorio', prioridad: 'recomendado' },
    { id: 'gorro', nombre: 'Gorro', emoji: '🧢', categoria: 'accesorio', prioridad: 'opcional' },
    { id: 'botas', nombre: 'Botas o calzado abrigado', emoji: '🥾', categoria: 'calzado', prioridad: 'recomendado' },
  ],
  6: [
    { id: 'capa-termica', nombre: 'Camiseta térmica enguatada', emoji: '👕', categoria: 'ropa', prioridad: 'imprescindible' },
    { id: 'jersey', nombre: 'Jersey grueso de lana', emoji: '🧶', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Jersey de cuello alto', 'Forro polar'] },
    { id: 'abrigo-invierno', nombre: 'Plumas o abrigo muy abrigado', emoji: '🧥', categoria: 'ropa', prioridad: 'imprescindible' },
    { id: 'pantalon-largo', nombre: 'Pantalón grueso con mallas debajo', emoji: '👖', categoria: 'ropa', prioridad: 'recomendado' },
    { id: 'bufanda', nombre: 'Bufanda o braga de cuello', emoji: '🧣', categoria: 'accesorio', prioridad: 'imprescindible' },
    { id: 'guantes', nombre: 'Guantes', emoji: '🧤', categoria: 'accesorio', prioridad: 'imprescindible' },
    { id: 'gorro', nombre: 'Gorro', emoji: '🧢', categoria: 'accesorio', prioridad: 'imprescindible' },
    { id: 'botas', nombre: 'Botas abrigadas', emoji: '🥾', categoria: 'calzado', prioridad: 'recomendado' },
  ],
};

const DESCRIPCION_NIVEL = ['Mucho calor', 'Calor', 'Templado', 'Fresco', 'Frío', 'Mucho frío', 'Frío extremo'];

/**
 * Calcula qué llevar para las horas en que vas a estar fuera.
 * @param horas Previsión horaria (puede cubrir varios días; se filtra por la franja).
 * @param franja Cuándo sales y cuándo vuelves.
 * @param preferencias Perfil térmico, desplazamiento, etc.
 */
export function recomendar(
  horas: HourlyWeather[],
  franja: FranjaFuera,
  preferencias: Preferencias = {},
): ResultadoRecomendacion {
  const perfil = preferencias.perfilTermico ?? 'normal';
  const desplazamiento = preferencias.desplazamiento ?? 'andando';
  const deportivo = preferencias.estilo === 'deportivo';
  const enFranja = horasEnFranja(horas, franja);
  if (enFranja.length === 0) {
    throw new Error('La previsión no cubre la franja indicada.');
  }

  const ajuste = UMBRALES.ajustePerfil[perfil] + UMBRALES.ajusteDesplazamiento[desplazamiento];
  const percibida = (h: HourlyWeather) => h.apparentTemperature + ajuste;

  const horaFria = enFranja.reduce((a, b) => (b.apparentTemperature < a.apparentTemperature ? b : a));
  const horaCalida = maxPor(enFranja, (h) => h.apparentTemperature);
  const horaLluvia = maxPor(enFranja, (h) => h.precipitationProbability);
  const horaRacha = maxPor(enFranja, (h) => h.windGusts);
  const horasDia = enFranja.filter((h) => h.isDay);
  const horaUv = horasDia.length ? maxPor(horasDia, (h) => h.uvIndex) : undefined;

  const resumen: ResumenFranja = {
    horas: enFranja.length,
    sensacionMin: redondear(horaFria.apparentTemperature),
    sensacionMax: redondear(horaCalida.apparentTemperature),
    sensacionPercibidaMin: redondear(percibida(horaFria)),
    sensacionPercibidaMax: redondear(percibida(horaCalida)),
    probLluviaMax: horaLluvia.precipitationProbability,
    horaProbLluviaMax: hhmm(horaLluvia.time),
    lluviaTotalMm: redondear(enFranja.reduce((s, h) => s + h.precipitation, 0)),
    vientoMax: redondear(Math.max(...enFranja.map((h) => h.windSpeed))),
    rachaMax: redondear(horaRacha.windGusts),
    horaRachaMax: hhmm(horaRacha.time),
    uvMax: horaUv ? redondear(horaUv.uvIndex) : 0,
    horaUvMax: horaUv ? hhmm(horaUv.time) : '',
    humedadMedia: enFranja.every((h) => typeof h.humidity === 'number')
      ? Math.round(enFranja.reduce((s, h) => s + (h.humidity as number), 0) / enFranja.length)
      : undefined,
  };

  const recs = new Map<string, Recomendacion>();
  const avisos: string[] = [];
  const poner = (r: Recomendacion) => {
    const previa = recs.get(r.id);
    const orden: Prioridad[] = ['opcional', 'recomendado', 'imprescindible'];
    if (!previa || orden.indexOf(r.prioridad) > orden.indexOf(previa.prioridad)) recs.set(r.id, r);
  };
  const quitar = (id: string) => recs.delete(id);

  // --- Temperatura -----------------------------------------------------------
  const nivel = nivelPorSensacion(resumen.sensacionPercibidaMin);
  const nivelCalido = nivelPorSensacion(resumen.sensacionPercibidaMax);
  const ajusteTexto =
    ajuste === 0 ? '' : ` (para ti, ${es(resumen.sensacionPercibidaMin)} °C)`;
  const motivoFrio = `Sensación mínima de ${es(resumen.sensacionMin)} °C a las ${hhmm(horaFria.time)}${ajusteTexto}`;
  const sensacionMedia = redondear(enFranja.reduce((s, h) => s + h.apparentTemperature, 0) / enFranja.length);
  const nivelDeporte = nivelPorSensacion(sensacionMedia + ajuste, UMBRALES.bandasDeporte);
  if (deportivo) {
    const motivo = `Sensación media de ${es(sensacionMedia)} °C; al moverte notarás unos 5-10 °C más`;
    for (const prenda of ROPA_DEPORTIVA_POR_NIVEL[nivelDeporte]) {
      poner({ ...prenda, motivo: prenda.id === 'sudadera-despues' ? 'Al parar te enfrías rápido; durante el ejercicio te sobra' : motivo });
    }
    if (resumen.sensacionMin < UMBRALES.deporteACubierto) {
      avisos.push(`Sensación de ${es(resumen.sensacionMin)} °C a las ${hhmm(horaFria.time)}: mejor entrena a cubierto.`);
    }
  } else {
    for (const prenda of ROPA_POR_NIVEL[nivel]) poner({ ...prenda, motivo: motivoFrio });
  }

  const oscilacion = resumen.sensacionPercibidaMax - resumen.sensacionPercibidaMin;
  if (!deportivo && oscilacion >= UMBRALES.oscilacionCapas && nivelCalido < nivel) {
    poner({
      id: 'capas',
      nombre: 'Ve por capas fáciles de quitar',
      emoji: '🧅',
      categoria: 'ropa',
      prioridad: 'recomendado',
      motivo: `La sensación cambia ${es(redondear(oscilacion))} °C: de ${es(resumen.sensacionMin)} °C a ${es(resumen.sensacionMax)} °C a las ${hhmm(horaCalida.time)}`,
    });
    // Si luego hace calor, debajo va manga corta en vez de larga: es lo que te quedará puesto.
    if (nivelCalido <= 1) {
      quitar('manga-larga');
      quitar('capa-termica');
      poner({
        id: 'camiseta',
        nombre: 'Camiseta de manga corta debajo',
        emoji: '👕',
        categoria: 'ropa',
        prioridad: 'imprescindible',
        motivo: `A las ${hhmm(horaCalida.time)} la sensación sube a ${es(resumen.sensacionMax)} °C`,
      });
    }
  }

  if (resumen.sensacionPercibidaMax >= UMBRALES.calor.agua) {
    poner({
      id: 'agua',
      nombre: 'Botella de agua',
      emoji: '💧',
      categoria: 'cuidado',
      prioridad: 'imprescindible',
      motivo: `Sensación de hasta ${es(resumen.sensacionMax)} °C a las ${hhmm(horaCalida.time)}`,
    });
    poner({
      id: 'ropa-clara',
      nombre: 'Ropa clara y holgada',
      emoji: '🤍',
      categoria: 'ropa',
      prioridad: 'recomendado',
      motivo: 'Refleja el sol y transpira mejor',
    });
  }
  if (resumen.sensacionMax >= UMBRALES.calor.aviso) {
    avisos.push(`Calor intenso: hasta ${es(resumen.sensacionMax)} °C de sensación. Evita esfuerzos en las horas centrales.`);
  }

  // --- Lluvia ----------------------------------------------------------------
  const L = UMBRALES.lluvia;
  const llueveSeguro = resumen.probLluviaMax >= L.probSegura || resumen.lluviaTotalMm >= L.mmSegura;
  const llueveQuiza = !llueveSeguro && resumen.probLluviaMax >= L.probPosible;
  const ventoso = resumen.rachaMax >= UMBRALES.viento.rachaSinParaguas;
  const sinParaguas = ventoso || desplazamiento === 'bici' || preferencias.prefiereChubasquero;
  const motivoLluvia =
    `${es(resumen.probLluviaMax)} % de lluvia a las ${resumen.horaProbLluviaMax}` +
    (resumen.lluviaTotalMm > 0 ? `, ${es(resumen.lluviaTotalMm)} mm en total` : '');

  if (llueveSeguro || llueveQuiza) {
    const prioridad: Prioridad = llueveSeguro ? 'imprescindible' : 'opcional';
    if (deportivo) {
      // Haciendo deporte no se lleva paraguas; con más de 15 °C mojarse no enfría y la chaqueta da calor.
      quitar('cortavientos');
      poner({
        id: 'chubasquero',
        nombre: 'Chaqueta impermeable ligera',
        emoji: '🌧️',
        categoria: 'ropa',
        prioridad: llueveSeguro && nivelDeporte >= 2 ? 'recomendado' : 'opcional',
        motivo: motivoLluvia,
      });
    } else if (sinParaguas) {
      const porque = ventoso
        ? `rachas de ${es(resumen.rachaMax)} km/h, el paraguas no aguantará`
        : desplazamiento === 'bici'
          ? 'vas en bici'
          : 'lo prefieres';
      poner({
        id: 'chubasquero',
        nombre: 'Chubasquero con capucha',
        emoji: '☔',
        categoria: 'ropa',
        prioridad,
        motivo: `${motivoLluvia}; ${porque}`,
      });
    } else {
      poner({
        id: 'paraguas',
        nombre: llueveSeguro ? 'Paraguas' : 'Paraguas plegable, por si acaso',
        emoji: '☂️',
        categoria: 'accesorio',
        prioridad,
        motivo: motivoLluvia,
      });
    }
  }
  if (resumen.lluviaTotalMm >= L.mmCalzado) {
    for (const id of ['calzado-transpirable', 'zapatillas', 'calzado-cerrado', 'botas']) quitar(id);
    poner({
      id: 'calzado-impermeable',
      nombre: deportivo ? 'Zapatillas con buen agarre' : nivel >= 4 ? 'Botas impermeables' : 'Calzado impermeable',
      emoji: '🥾',
      categoria: 'calzado',
      prioridad: 'recomendado',
      motivo: `${es(resumen.lluviaTotalMm)} mm previstos mientras estás fuera`,
    });
  }

  // --- Viento ----------------------------------------------------------------
  const V = UMBRALES.viento;
  if (
    (resumen.vientoMax >= V.vientoCortavientos || resumen.rachaMax >= V.rachaCortavientos) &&
    !recs.has('chubasquero') &&
    (deportivo ? nivelDeporte >= 2 : nivel >= 1)
  ) {
    poner({
      id: 'cortavientos',
      nombre: deportivo ? 'Cortavientos ligero' : 'Cortavientos',
      emoji: '🌬️',
      categoria: 'ropa',
      prioridad: 'recomendado',
      motivo: `Viento de ${es(resumen.vientoMax)} km/h con rachas de ${es(resumen.rachaMax)} km/h a las ${resumen.horaRachaMax}`,
    });
  }
  if (resumen.rachaMax >= V.rachaAviso) {
    avisos.push(`Rachas muy fuertes (${es(resumen.rachaMax)} km/h a las ${resumen.horaRachaMax}). Cuidado con objetos sueltos y árboles.`);
  }

  // --- Sol / UV --------------------------------------------------------------
  const U = UMBRALES.uv;
  const ajusteUv = preferencias.pielSensible ? U.ajustePielSensible : 0;
  const uv = resumen.uvMax;
  const motivoUv = `Índice UV ${uv} a las ${resumen.horaUvMax}`;
  if (uv >= U.gafas + ajusteUv) {
    poner({ id: 'gafas-sol', nombre: 'Gafas de sol', emoji: '🕶️', categoria: 'accesorio', prioridad: 'recomendado', motivo: motivoUv });
  }
  if (uv >= U.crema + ajusteUv) {
    const alto = uv >= U.gorra + ajusteUv;
    poner({
      id: 'crema-solar',
      nombre: alto ? 'Crema solar SPF 50' : 'Crema solar SPF 30',
      emoji: '🧴',
      categoria: 'cuidado',
      prioridad: alto ? 'imprescindible' : 'recomendado',
      motivo: motivoUv,
    });
  }
  if (uv >= U.gorra + ajusteUv) {
    poner({ id: 'gorra', nombre: deportivo ? 'Gorra deportiva' : 'Gorra o sombrero', emoji: deportivo ? '🧢' : '👒', categoria: 'accesorio', prioridad: 'recomendado', motivo: motivoUv });
  }
  if (uv >= U.sombra + ajusteUv) {
    avisos.push(`UV muy alto (${uv}) hacia las ${resumen.horaUvMax}: busca sombra en las horas centrales.`);
  }

  // --- Desplazamiento --------------------------------------------------------
  if (!deportivo && desplazamiento === 'bici' && nivel >= 3) {
    poner({ id: 'guantes', nombre: 'Guantes', emoji: '🧤', categoria: 'accesorio', prioridad: 'recomendado', motivo: 'En bici las manos se enfrían rápido' });
  }

  // --- Salida ----------------------------------------------------------------
  const ordenPrioridad: Record<Prioridad, number> = { imprescindible: 0, recomendado: 1, opcional: 2 };
  const ordenCategoria: Record<Categoria, number> = { ropa: 0, calzado: 1, accesorio: 2, cuidado: 3 };
  const recomendaciones = [...recs.values()].sort(
    (a, b) => ordenPrioridad[a.prioridad] - ordenPrioridad[b.prioridad] || ordenCategoria[a.categoria] - ordenCategoria[b.categoria],
  );

  return {
    titular: construirTitular(nivel, llueveSeguro, llueveQuiza, resumen, recs),
    clima: construirClima(nivel, llueveSeguro, llueveQuiza, resumen),
    ...describirConjunto({
      deportivo,
      nivel,
      nivelDeporte,
      nivelCalido,
      oscilacion,
      llueveSeguro,
      llueveQuiza,
      impermeable: recs.has('chubasquero'),
      cortavientos: recs.has('cortavientos'),
      calzadoImpermeable: recs.has('calzado-impermeable'),
      resumen,
      franja,
      horaCalida: hhmm(horaCalida.time),
      complementos: recomendaciones.filter((r) => r.categoria === 'accesorio' || r.categoria === 'cuidado'),
    }),
    nivelAbrigo: nivel,
    recomendaciones,
    avisos,
    resumen,
  };
}

function momentoDelDia(hora: string): string {
  const h = Number(hora.slice(0, 2));
  if (h < 6) return 'de madrugada';
  if (h < 13) return 'por la mañana';
  if (h < 20) return 'por la tarde';
  return 'por la noche';
}

function construirClima(nivel: number, llueveSeguro: boolean, llueveQuiza: boolean, r: ResumenFranja): string {
  const partes: string[] = [DESCRIPCION_NIVEL[nivel]];
  if (llueveSeguro) partes.push(`con lluvia ${momentoDelDia(r.horaProbLluviaMax)}`);
  else if (llueveQuiza) partes.push('con posibilidad de lluvia');
  if (r.rachaMax >= UMBRALES.viento.rachaCortavientos) partes.push('y viento fuerte');
  return partes.join(' ');
}

function construirTitular(
  nivel: number,
  llueveSeguro: boolean,
  llueveQuiza: boolean,
  r: ResumenFranja,
  recs: Map<string, Recomendacion>,
): string {

  const clave = ['abrigo-invierno', 'abrigo', 'chaqueta-entretiempo', 'chaqueta-fina', 'camiseta', 'camiseta-ligera', 'manga-larga', 'capa-termica']
    .map((id) => recs.get(id))
    .find(Boolean);
  const llevar = [clave?.nombre.toLowerCase()];
  if (recs.has('chubasquero')) llevar.push('chubasquero');
  else if (recs.get('paraguas')?.prioridad === 'imprescindible') llevar.push('paraguas');
  if (recs.get('crema-solar')?.prioridad === 'imprescindible') llevar.push('crema solar');

  const lista = llevar.filter(Boolean) as string[];
  const texto = lista.length > 1 ? `${lista.slice(0, -1).join(', ')} y ${lista.at(-1)}` : lista[0] ?? '';
  return `${construirClima(nivel, llueveSeguro, llueveQuiza, r)}: ${texto}`;
}

// ---------------------------------------------------------------------------
// Conjunto por capas y descripción en texto
// ---------------------------------------------------------------------------

/** [SUPOSICIÓN] Prendas por nivel de abrigo (0 mucho calor … 6 frío extremo). */
const CAPAS: Record<number, Omit<Conjunto, 'complementos' | 'tejidos'>> = {
  0: { parteArriba: 'una camiseta de tirantes o de manga corta muy fina', manga: 'corta', capaMedia: null, capaExterior: null, parteAbajo: 'pantalón corto, falda o vestido', calzado: 'sandalias o zapatillas transpirables' },
  1: { parteArriba: 'una camiseta de manga corta', manga: 'corta', capaMedia: null, capaExterior: null, parteAbajo: 'un pantalón ligero o corto', calzado: 'zapatillas' },
  2: { parteArriba: 'una camiseta de manga larga o una camisa', manga: 'larga', capaMedia: null, capaExterior: 'una chaqueta fina (vaquera o cazadora ligera)', parteAbajo: 'un pantalón largo, vaquero o chino', calzado: 'zapatillas' },
  3: { parteArriba: 'una camiseta de manga larga', manga: 'larga', capaMedia: 'un jersey fino o una sudadera', capaExterior: 'una chaqueta de entretiempo o cazadora', parteAbajo: 'un vaquero o pantalón largo', calzado: 'calzado cerrado' },
  4: { parteArriba: 'una camiseta de manga larga', manga: 'larga', capaMedia: 'un jersey grueso', capaExterior: 'un chaquetón o abrigo', parteAbajo: 'un pantalón largo grueso', calzado: 'botines o calzado cerrado' },
  5: { parteArriba: 'una camiseta enguatada', manga: 'enguatada', capaMedia: 'un jersey grueso o forro polar', capaExterior: 'un plumas o chaquetón de invierno', parteAbajo: 'un pantalón grueso (o mallas debajo si te quedas quieto)', calzado: 'botas' },
  6: { parteArriba: 'una camiseta térmica enguatada', manga: 'enguatada', capaMedia: 'un forro polar y un jersey grueso', capaExterior: 'un plumas largo', parteAbajo: 'mallas térmicas debajo del pantalón', calzado: 'botas abrigadas' },
};

const SENSACION = ['mucho calor', 'calor', 'una temperatura agradable', 'fresco', 'frío', 'mucho frío', 'un frío extremo'];

/** [SUPOSICIÓN] Humedad ≥ 80 % con frío o ≥ 65 % con calor cambia los tejidos recomendados; ≤ 30 % es aire seco. */
const HUMEDAD = { altaFrio: 80, altaCalor: 65, baja: 30 };

interface ContextoConjunto {
  deportivo: boolean;
  nivelDeporte: number;
  nivel: number;
  nivelCalido: number;
  oscilacion: number;
  llueveSeguro: boolean;
  llueveQuiza: boolean;
  impermeable: boolean;
  cortavientos: boolean;
  calzadoImpermeable: boolean;
  resumen: ResumenFranja;
  franja: FranjaFuera;
  horaCalida: string;
  complementos: Recomendacion[];
}

function quitarArticulo(t: string): string {
  return t.replace(/^(un|una|unos|unas) /, '');
}

/** "un jersey grueso" → "el jersey grueso"; "una sudadera" → "la sudadera". */
function articuloDefinido(t: string): string {
  return t.replace(/^una /, 'la ').replace(/^un /, 'el ').replace(/^unos /, 'los ').replace(/^unas /, 'las ');
}

function unirLista(xs: string[]): string {
  return xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0] ?? '';
}

function describirConjunto(c: ContextoConjunto): { conjunto: Conjunto; descripcion: string; tiempo: string } {
  const base = c.deportivo ? CAPAS_DEPORTIVAS[c.nivelDeporte] : CAPAS[c.nivel];
  const r = c.resumen;
  let capaExterior = base.capaExterior;
  let calzado = base.calzado;
  let { parteArriba, manga } = base;
  if (!c.deportivo && c.oscilacion >= UMBRALES.oscilacionCapas && c.nivelCalido <= 1 && c.nivel > c.nivelCalido) {
    ({ parteArriba, manga } = CAPAS[1]);
  }

  // Lluvia y viento cambian la capa de fuera.
  if (c.deportivo) {
    if (c.impermeable) capaExterior = 'una chaqueta impermeable ligera';
    else if (c.cortavientos) capaExterior ??= 'un cortavientos ligero';
  } else if (c.impermeable) {
    capaExterior = c.nivel >= 4 ? `${capaExterior} impermeable, o un chubasquero encima` : 'un chubasquero o chaqueta impermeable con capucha';
  } else if (c.cortavientos) {
    capaExterior = c.nivel >= 3 ? `${capaExterior} que corte el viento` : 'un cortavientos ligero';
  } else if (c.llueveSeguro && capaExterior && c.nivel >= 3) {
    capaExterior = `${capaExterior}, mejor si repele el agua`;
  }
  if (c.calzadoImpermeable) calzado = c.deportivo ? 'zapatillas con buen agarre' : c.nivel >= 4 ? 'botas o botines impermeables' : 'calzado impermeable (nada de lona)';

  // Humedad: no cambia el nivel (la sensación térmica ya la incluye) sino los tejidos.
  let tejidos: string | null = null;
  const hum = r.humedadMedia;
  if (hum !== undefined) {
    if (hum >= HUMEDAD.altaFrio && c.nivel >= 3) {
      tejidos = `Con un ${hum} % de humedad el frío cala más: mejor ${c.deportivo ? 'tejidos técnicos' : 'lana o tejidos técnicos'} que algodón, que retiene la humedad.`;
    } else if (hum >= HUMEDAD.altaCalor && c.nivelCalido <= 1) {
      tejidos = `Con un ${hum} % de humedad va a haber bochorno: elige ${c.deportivo ? 'tejido técnico transpirable' : 'lino, algodón fino o tejido técnico transpirable,'} y colores claros.`;
    } else if (hum <= HUMEDAD.baja) {
      tejidos = `El aire está seco (${hum} %): crema hidratante y bálsamo labial.`;
    }
  }

  const complementos = c.complementos.map((x) => x.nombre.charAt(0).toLowerCase() + x.nombre.slice(1));
  const conjunto: Conjunto = { ...base, parteArriba, manga, capaExterior, calzado, complementos, tejidos };

  // --- Texto -----------------------------------------------------------------
  const frases: string[] = [];
  const rango = r.sensacionMin === r.sensacionMax ? `${es(r.sensacionMin)} °C` : `de ${es(r.sensacionMin)} a ${es(r.sensacionMax)} °C`;
  let clima = `Entre las ${hhmm(c.franja.inicio)} y las ${hhmm(c.franja.fin)} vas a notar ${SENSACION[c.nivel]} (sensación ${rango})`;
  if (c.llueveSeguro) clima += ` y se espera lluvia ${momentoDelDia(r.horaProbLluviaMax)}`;
  else if (c.llueveQuiza) clima += ` y puede caer algo de lluvia`;
  if (r.rachaMax >= UMBRALES.viento.rachaSinParaguas) clima += `, con rachas de viento de ${es(r.rachaMax)} km/h`;
  frases.push(`${clima}.`);
  const tiempo = [`${clima}.`];
  if (c.oscilacion >= UMBRALES.oscilacionCapas && c.nivelCalido < c.nivel) {
    tiempo.push(`Hacia las ${c.horaCalida} la sensación sube a ${es(r.sensacionMax)} °C.`);
  }
  if (hum !== undefined) {
    const matiz = hum >= HUMEDAD.altaFrio && c.nivel >= 3 ? ', así que el frío calará más'
      : hum >= HUMEDAD.altaCalor && c.nivelCalido <= 1 ? ', así que habrá bochorno'
      : hum <= HUMEDAD.baja ? ': el aire estará seco' : ''
    tiempo.push(`Humedad media del ${hum} %${matiz}.`);
  }

  let ropa = `Ponte ${conjunto.parteArriba}`;
  if (conjunto.capaMedia) ropa += `, encima ${conjunto.capaMedia}`;
  if (conjunto.capaExterior) ropa += conjunto.capaMedia ? ` y, por fuera, ${conjunto.capaExterior}` : ` y encima ${conjunto.capaExterior}`;
  frases.push(`${ropa}.`);
  frases.push(`Abajo, ${quitarArticulo(conjunto.parteAbajo)}, y de calzado, ${conjunto.calzado}.`);

  if (!c.deportivo && c.oscilacion >= UMBRALES.oscilacionCapas && c.nivelCalido < c.nivel) {
    const calido = CAPAS[c.nivelCalido];
    const quitar = [calido.capaExterior ? null : base.capaExterior, calido.capaMedia ? null : base.capaMedia].filter(Boolean) as string[];
    const quitarTexto = quitar.length ? `podrás quitarte ${unirLista(quitar.map(articuloDefinido))}` : 'te sobrará algo de ropa';
    frases.push(`Hacia las ${c.horaCalida} la sensación sube a ${es(r.sensacionMax)} °C y ${quitarTexto}, así que mejor capas fáciles de quitar.`);
  }
  if (tejidos) frases.push(tejidos);
  if (complementos.length) frases.push(`No olvides: ${unirLista(complementos)}.`);

  return { conjunto, descripcion: frases.join(' '), tiempo: tiempo.join(' ') };
}
