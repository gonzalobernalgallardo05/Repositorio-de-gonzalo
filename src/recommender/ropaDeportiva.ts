/**
 * Prendas del estilo deportivo por nivel de abrigo (0 mucho calor … 6 frío extremo).
 *
 * [SUPOSICIÓN] "Deportivo" = ir cómodo con ropa de deporte (chándal, sudadera, zapatillas) el rato que
 * estás fuera, con los mismos umbrales que el estilo arreglado. No baja el abrigo por hacer ejercicio.
 *
 * Los `id` coinciden con los de la prenda equivalente del estilo arreglado: así el motor les aplica
 * las mismas reglas.
 */
import type { Conjunto, Recomendacion } from './recommender.ts';

export const ROPA_DEPORTIVA_POR_NIVEL: Record<number, Omit<Recomendacion, 'motivo'>[]> = {
  0: [
    { id: 'camiseta-ligera', nombre: 'Camiseta técnica de tirantes', emoji: '🎽', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Manga corta muy fina'] },
    { id: 'pantalon-corto', nombre: 'Pantalón corto de deporte', emoji: '🩳', categoria: 'ropa', prioridad: 'recomendado' },
    { id: 'zapatillas', nombre: 'Zapatillas transpirables', emoji: '👟', categoria: 'calzado', prioridad: 'recomendado' },
  ],
  1: [
    { id: 'camiseta', nombre: 'Camiseta técnica de manga corta', emoji: '🎽', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Camiseta de algodón', 'Polo deportivo'] },
    { id: 'pantalon-ligero', nombre: 'Pantalón corto de deporte', emoji: '🩳', categoria: 'ropa', prioridad: 'recomendado', alternativas: ['Mallas cortas', 'Joggers finos'] },
    { id: 'zapatillas', nombre: 'Zapatillas de deporte', emoji: '👟', categoria: 'calzado', prioridad: 'recomendado' },
  ],
  2: [
    { id: 'manga-larga', nombre: 'Camiseta técnica de manga larga', emoji: '👕', categoria: 'ropa', prioridad: 'imprescindible' },
    { id: 'chaqueta-fina', nombre: 'Sudadera fina con cremallera', emoji: '🧥', categoria: 'ropa', prioridad: 'recomendado', alternativas: ['Sudadera sin capucha', 'Chaqueta de chándal'] },
    { id: 'pantalon-largo', nombre: 'Pantalón de chándal', emoji: '👖', categoria: 'ropa', prioridad: 'recomendado', alternativas: ['Mallas largas', 'Joggers'] },
    { id: 'zapatillas', nombre: 'Zapatillas de deporte', emoji: '👟', categoria: 'calzado', prioridad: 'recomendado' },
  ],
  3: [
    { id: 'manga-larga', nombre: 'Camiseta técnica de manga larga', emoji: '👕', categoria: 'ropa', prioridad: 'imprescindible' },
    { id: 'jersey', nombre: 'Sudadera con capucha', emoji: '🧶', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Sudadera de cuello redondo', 'Sudadera de media cremallera'] },
    { id: 'chaqueta-entretiempo', nombre: 'Chaqueta de chándal', emoji: '🧥', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Cortavientos', 'Chaleco acolchado'] },
    { id: 'pantalon-largo', nombre: 'Pantalón de chándal', emoji: '👖', categoria: 'ropa', prioridad: 'recomendado', alternativas: ['Mallas largas', 'Joggers'] },
    { id: 'zapatillas', nombre: 'Zapatillas de deporte', emoji: '👟', categoria: 'calzado', prioridad: 'recomendado' },
  ],
  4: [
    { id: 'manga-larga', nombre: 'Camiseta técnica de manga larga', emoji: '👕', categoria: 'ropa', prioridad: 'imprescindible' },
    { id: 'jersey', nombre: 'Sudadera gruesa', emoji: '🧶', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Sudadera afelpada', 'Forro polar fino'] },
    { id: 'abrigo', nombre: 'Chaqueta deportiva acolchada', emoji: '🧥', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Softshell', 'Parka deportiva'] },
    { id: 'pantalon-largo', nombre: 'Pantalón de chándal afelpado', emoji: '👖', categoria: 'ropa', prioridad: 'recomendado', alternativas: ['Mallas térmicas'] },
    { id: 'bufanda', nombre: 'Braga de cuello', emoji: '🧣', categoria: 'accesorio', prioridad: 'opcional' },
    { id: 'zapatillas', nombre: 'Zapatillas de deporte', emoji: '👟', categoria: 'calzado', prioridad: 'recomendado' },
  ],
  5: [
    { id: 'capa-termica', nombre: 'Camiseta enguatada', emoji: '👕', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Camiseta térmica'] },
    { id: 'jersey', nombre: 'Sudadera forrada', emoji: '🧶', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Forro polar', 'Sudadera gruesa con capucha'] },
    { id: 'abrigo-invierno', nombre: 'Plumas deportivo', emoji: '🧥', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Parka deportiva forrada'] },
    { id: 'pantalon-largo', nombre: 'Pantalón de chándal afelpado', emoji: '👖', categoria: 'ropa', prioridad: 'recomendado', alternativas: ['Mallas térmicas'] },
    { id: 'bufanda', nombre: 'Braga de cuello', emoji: '🧣', categoria: 'accesorio', prioridad: 'recomendado' },
    { id: 'guantes', nombre: 'Guantes deportivos', emoji: '🧤', categoria: 'accesorio', prioridad: 'recomendado' },
    { id: 'gorro', nombre: 'Gorro', emoji: '🧢', categoria: 'accesorio', prioridad: 'opcional' },
    { id: 'botas', nombre: 'Zapatillas de montaña', emoji: '🥾', categoria: 'calzado', prioridad: 'recomendado' },
  ],
  6: [
    { id: 'capa-termica', nombre: 'Camiseta térmica enguatada', emoji: '👕', categoria: 'ropa', prioridad: 'imprescindible' },
    { id: 'jersey', nombre: 'Forro polar', emoji: '🧶', categoria: 'ropa', prioridad: 'imprescindible', alternativas: ['Sudadera forrada'] },
    { id: 'abrigo-invierno', nombre: 'Plumas deportivo muy abrigado', emoji: '🧥', categoria: 'ropa', prioridad: 'imprescindible' },
    { id: 'pantalon-largo', nombre: 'Chándal afelpado con mallas debajo', emoji: '👖', categoria: 'ropa', prioridad: 'recomendado' },
    { id: 'bufanda', nombre: 'Braga de cuello', emoji: '🧣', categoria: 'accesorio', prioridad: 'imprescindible' },
    { id: 'guantes', nombre: 'Guantes térmicos', emoji: '🧤', categoria: 'accesorio', prioridad: 'imprescindible' },
    { id: 'gorro', nombre: 'Gorro térmico', emoji: '🧢', categoria: 'accesorio', prioridad: 'imprescindible' },
    { id: 'botas', nombre: 'Botas de montaña abrigadas', emoji: '🥾', categoria: 'calzado', prioridad: 'recomendado' },
  ],
};

export const CAPAS_DEPORTIVAS: Record<number, Omit<Conjunto, 'complementos' | 'tejidos'>> = {
  0: { parteArriba: 'una camiseta técnica de tirantes', manga: 'corta', capaMedia: null, capaExterior: null, parteAbajo: 'un pantalón corto de deporte', calzado: 'zapatillas transpirables' },
  1: { parteArriba: 'una camiseta técnica de manga corta', manga: 'corta', capaMedia: null, capaExterior: null, parteAbajo: 'un pantalón corto o mallas cortas', calzado: 'zapatillas de deporte' },
  2: { parteArriba: 'una camiseta técnica de manga larga', manga: 'larga', capaMedia: null, capaExterior: 'una sudadera fina con cremallera', parteAbajo: 'un pantalón de chándal o mallas', calzado: 'zapatillas de deporte' },
  3: { parteArriba: 'una camiseta técnica de manga larga', manga: 'larga', capaMedia: 'una sudadera con capucha', capaExterior: 'una chaqueta de chándal', parteAbajo: 'un pantalón de chándal o mallas', calzado: 'zapatillas de deporte' },
  4: { parteArriba: 'una camiseta técnica de manga larga', manga: 'larga', capaMedia: 'una sudadera gruesa', capaExterior: 'una chaqueta deportiva acolchada', parteAbajo: 'un pantalón de chándal afelpado', calzado: 'zapatillas de deporte' },
  5: { parteArriba: 'una camiseta enguatada', manga: 'enguatada', capaMedia: 'una sudadera forrada', capaExterior: 'un plumas deportivo', parteAbajo: 'un pantalón de chándal afelpado', calzado: 'zapatillas de montaña' },
  6: { parteArriba: 'una camiseta térmica enguatada', manga: 'enguatada', capaMedia: 'un forro polar', capaExterior: 'un plumas deportivo muy abrigado', parteAbajo: 'mallas térmicas debajo de un pantalón de chándal afelpado', calzado: 'botas de montaña abrigadas' },
};
