# Recomendador de qué llevar

Módulo TypeScript puro (sin dependencias ni React). Recibe la previsión horaria de
`src/weather` (°C, mm, km/h), la franja en la que vas a estar fuera y tus preferencias,
y devuelve qué ropa y accesorios llevar, cada uno con su motivo.

```ts
import { recomendar } from './recommender/index.ts';

const r = recomendar(forecast.hourly,
  { inicio: '2026-12-11T08:00', fin: '2026-12-11T20:00' },
  { perfilTermico: 'friolero', desplazamiento: 'andando', pielSensible: false });

r.titular          // "Frío con lluvia por la tarde: abrigo y paraguas"
r.nivelAbrigo      // 0 (mucho calor) … 6 (frío extremo): útil para colores o ilustraciones
r.recomendaciones  // [{ id, nombre, emoji, categoria, prioridad, motivo }], imprescindibles primero
r.avisos           // ["Rachas muy fuertes (75 km/h a las 15:00)…"]
r.resumen          // mín/máx de sensación, lluvia, viento y UV de la franja
```

Preferencias: `perfilTermico` (`friolero` | `normal` | `caluroso`),
`desplazamiento` (`andando` | `bici` | `transporte` | `coche`), `pielSensible`, `prefiereChubasquero`.

Tests: `node --test 'src/recommender/*.test.ts'` (Node 22.18+).

## Cómo decide

- **Ropa:** según la sensación térmica **mínima** de la franja (la ropa la llevas todo el rato),
  ajustada a tu perfil. Si la sensación varía 8 °C o más, añade "ve por capas".
- **Lluvia:** ≥ 60 % o ≥ 1 mm → paraguas imprescindible; 30–59 % → plegable opcional;
  ≥ 3 mm acumulados → calzado impermeable. Con rachas ≥ 40 km/h, en bici o si lo prefieres → chubasquero.
- **Viento:** medio ≥ 25 km/h o rachas ≥ 50 → cortavientos; rachas ≥ 70 → aviso.
- **Sol:** solo cuenta el UV de horas de día. UV ≥ 3 gafas y SPF 30; ≥ 6 SPF 50 y gorra; ≥ 8 aviso de sombra.
- **Calor:** sensación ≥ 30 °C → agua y ropa clara; ≥ 35 °C → aviso.

## Suposiciones (marcadas `[SUPOSICIÓN]` en `UMBRALES`)

Todos los umbrales están en el objeto `UMBRALES` para poder afinarlos sin tocar la lógica.

1. Friolero = siente 3 °C menos; caluroso = 3 °C más.
2. En bici el viento enfría ~3 °C más; en coche se suma 1 °C.
3. Bandas de abrigo por sensación percibida: ≥27 mucho calor, 21–27 calor, 16–21 templado,
   11–16 fresco, 5–11 frío, 0–5 mucho frío, <0 frío extremo.
4. Los umbrales de lluvia, viento y calor de arriba son criterio propio, no un estándar.
   Los de UV siguen la escala de la OMS; con piel sensible bajan 1 punto.
5. Las horas se comparan como hora local sin zona, igual que las devuelve Open-Meteo con `timezone=auto`.
