/**
 * Ropa para hacer deporte al aire libre, por nivel (ver `UMBRALES.bandasDeporte`: 0 calor … 6 mucho frío).
 *
 * Basado en cómo visten los corredores: al moverte entras en calor y notas unos 5–10 °C más, así que se sale
 * con algo de fresco y pocas capas. Las prendas por temperatura siguen las guías de:
 * - Nike: https://www.nike.com/a/what-to-wear-by-temperature
 * - Brooks: https://www.brooksrunning.com/es_es/blog/gear-stories/running-clothes-for-different-temperatures.html
 * - CorrerJuntos: https://www.correrjuntos.com/blog/ropa-correr-segun-temperatura
 * - Mayo Clinic (abrigarse de más es un error; límite de frío): https://sportsmedicine.mayoclinic.org/news/exercising-outdoors-in-winter
 *
 * Los `id` coinciden con los de la prenda equivalente del estilo arreglado.
 */
import type { Conjunto, Recomendacion } from './recommender.ts';

const ZAPATILLAS = { id: 'zapatillas', nombre: 'Zapatillas de deporte', emoji: '👟', categoria: 'calzado', prioridad: 'recomendado' } as const;
/** Para no quedarte frío al parar; no se lleva puesta durante el ejercicio. */
const SUDADERA_DESPUES = { id: 'sudadera-despues', nombre: 'Sudadera para ponerte al terminar', emoji: '🎒', categoria: 'ropa', prioridad: 'opcional' } as const;

export const ROPA_DEPORTIVA_POR_NIVEL: Record<number, Omit<Recomendacion, 'motivo'>[]> = {
  0: [
    { id: 'camiseta-ligera', nombre: 'Camiseta técnica de tirantes', emoji: '🎽', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Manga corta muy fina'] },
    { id: 'pantalon-corto', nombre: 'Pantalón corto de deporte', emoji: '🩳', categoria: 'ropa', prioridad: 'imprescindible' },
    ZAPATILLAS,
  ],
  1: [
    { id: 'camiseta', nombre: 'Camiseta técnica de manga corta', emoji: '🎽', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Tirantes'] },
    { id: 'pantalon-corto', nombre: 'Pantalón corto de deporte', emoji: '🩳', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Mallas cortas'] },
    ZAPATILLAS,
  ],
  2: [
    { id: 'camiseta', nombre: 'Camiseta técnica de manga corta', emoji: '🎽', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Manga larga fina'] },
    { id: 'pantalon-corto', nombre: 'Pantalón corto de deporte', emoji: '🩳', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Mallas finas'] },
    SUDADERA_DESPUES,
    ZAPATILLAS,
  ],
  3: [
    { id: 'manga-larga', nombre: 'Camiseta técnica de manga larga', emoji: '👕', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Manga corta con manguitos'] },
    { id: 'pantalon-largo', nombre: 'Mallas largas', emoji: '👖', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Pantalón corto si vas a ritmo fuerte'] },
    SUDADERA_DESPUES,
    { id: 'guantes', nombre: 'Guantes finos', emoji: '🧤', categoria: 'accesorio', prioridad: 'opcional' },
    { id: 'gorro', nombre: 'Cinta para las orejas', emoji: '👂', categoria: 'accesorio', prioridad: 'opcional' },
    ZAPATILLAS,
  ],
  4: [
    { id: 'capa-termica', nombre: 'Camiseta térmica de manga larga', emoji: '👕', categoria: 'ropa', prioridad: 'imprescindible' },
    { id: 'pantalon-largo', nombre: 'Mallas largas', emoji: '👖', categoria: 'ropa', prioridad: 'imprescindible' },
    { id: 'cortavientos', nombre: 'Cortavientos ligero', emoji: '🌬️', categoria: 'ropa', prioridad: 'recomendado', alternativas: ['Chaleco fino'] },
    SUDADERA_DESPUES,
    { id: 'guantes', nombre: 'Guantes finos', emoji: '🧤', categoria: 'accesorio', prioridad: 'recomendado' },
    { id: 'gorro', nombre: 'Cinta para las orejas', emoji: '👂', categoria: 'accesorio', prioridad: 'recomendado', alternativas: ['Gorro fino'] },
    ZAPATILLAS,
  ],
  5: [
    { id: 'capa-termica', nombre: 'Camiseta térmica enguatada', emoji: '👕', categoria: 'ropa', prioridad: 'imprescindible' },
    { id: 'cortavientos', nombre: 'Cortavientos ligero', emoji: '🌬️', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Sudadera técnica fina'] },
    { id: 'pantalon-largo', nombre: 'Mallas térmicas', emoji: '👖', categoria: 'ropa', prioridad: 'imprescindible' },
    SUDADERA_DESPUES,
    { id: 'guantes', nombre: 'Guantes', emoji: '🧤', categoria: 'accesorio', prioridad: 'imprescindible' },
    { id: 'gorro', nombre: 'Gorro fino que tape las orejas', emoji: '🧢', categoria: 'accesorio', prioridad: 'imprescindible' },
    { id: 'bufanda', nombre: 'Braga de cuello', emoji: '🧣', categoria: 'accesorio', prioridad: 'recomendado' },
    ZAPATILLAS,
  ],
  6: [
    { id: 'capa-termica', nombre: 'Camiseta térmica enguatada', emoji: '👕', categoria: 'ropa', prioridad: 'imprescindible' },
    { id: 'jersey', nombre: 'Sudadera técnica fina', emoji: '🧶', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Forro polar fino'] },
    { id: 'cortavientos', nombre: 'Chaqueta cortavientos', emoji: '🌬️', categoria: 'ropa', prioridad: 'imprescindible' },
    { id: 'pantalon-largo', nombre: 'Mallas térmicas', emoji: '👖', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Pantalón cortavientos encima'] },
    { id: 'guantes', nombre: 'Guantes gruesos', emoji: '🧤', categoria: 'accesorio', prioridad: 'imprescindible', alternativas: ['Manoplas'] },
    { id: 'gorro', nombre: 'Gorro que tape las orejas', emoji: '🧢', categoria: 'accesorio', prioridad: 'imprescindible' },
    { id: 'bufanda', nombre: 'Braga de cuello', emoji: '🧣', categoria: 'accesorio', prioridad: 'imprescindible' },
    ZAPATILLAS,
  ],
};

export const CAPAS_DEPORTIVAS: Record<number, Omit<Conjunto, 'complementos' | 'tejidos'>> = {
  0: { parteArriba: 'una camiseta técnica de tirantes', manga: 'corta', capaMedia: null, capaExterior: null, parteAbajo: 'un pantalón corto de deporte', calzado: 'zapatillas de deporte' },
  1: { parteArriba: 'una camiseta técnica de manga corta', manga: 'corta', capaMedia: null, capaExterior: null, parteAbajo: 'un pantalón corto de deporte', calzado: 'zapatillas de deporte' },
  2: { parteArriba: 'una camiseta técnica de manga corta', manga: 'corta', capaMedia: null, capaExterior: null, parteAbajo: 'un pantalón corto de deporte', calzado: 'zapatillas de deporte' },
  3: { parteArriba: 'una camiseta técnica de manga larga', manga: 'larga', capaMedia: null, capaExterior: null, parteAbajo: 'mallas largas', calzado: 'zapatillas de deporte' },
  4: { parteArriba: 'una camiseta térmica de manga larga', manga: 'larga', capaMedia: null, capaExterior: 'un cortavientos ligero', parteAbajo: 'mallas largas', calzado: 'zapatillas de deporte' },
  5: { parteArriba: 'una camiseta térmica enguatada', manga: 'enguatada', capaMedia: null, capaExterior: 'un cortavientos ligero', parteAbajo: 'mallas térmicas', calzado: 'zapatillas de deporte' },
  6: { parteArriba: 'una camiseta térmica enguatada', manga: 'enguatada', capaMedia: 'una sudadera técnica fina', capaExterior: 'una chaqueta cortavientos', parteAbajo: 'mallas térmicas', calzado: 'zapatillas de deporte' },
};
