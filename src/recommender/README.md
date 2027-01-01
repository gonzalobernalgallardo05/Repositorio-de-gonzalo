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
r.clima            // "Frío con lluvia por la tarde" (titular sin prendas)
r.tiempo           // solo el tiempo de la franja, sin ropa: es el texto que muestra la tarjeta
r.nivelAbrigo      // 0 (mucho calor) … 6 (frío extremo): útil para colores o ilustraciones
r.recomendaciones  // [{ id, nombre, emoji, categoria, prioridad, motivo, alternativas? }], imprescindibles primero
r.avisos           // ["Rachas muy fuertes (75 km/h a las 15:00)…"]
r.resumen          // mín/máx de sensación, lluvia, viento, UV y humedad media de la franja
r.conjunto         // { parteArriba, manga, capaMedia, capaExterior, parteAbajo, calzado, complementos, tejidos }
r.descripcion      // "Entre las 08:00 y las 20:00 vas a notar frío (sensación 7 °C) y se espera lluvia
                   //  por la tarde. Ponte una camiseta de manga larga, encima un jersey grueso y, por fuera,
                   //  un chaquetón o abrigo, mejor si repele el agua. Abajo, pantalón largo grueso, y de
                   //  calzado, botas o botines impermeables. Con un 88 % de humedad el frío cala más: mejor
                   //  lana o tejidos técnicos que algodón… No olvides: paraguas y bufanda."
```

`humidity` (0–100) es opcional en cada hora; si viene, se usa para el consejo de tejidos.

Preferencias: `estilo` (`arreglado`, por defecto, | `deportivo`), `perfilTermico` (`friolero` | `normal` | `caluroso`),
`desplazamiento` (`andando` | `bici` | `transporte` | `coche`), `pielSensible`, `prefiereChubasquero`.

Tests: `node --test 'src/recommender/*.test.ts'` (Node 22.18+).

## Cómo decide

- **Ropa:** según la sensación térmica **mínima** de la franja (la ropa la llevas todo el rato),
  ajustada a tu perfil. Si la sensación varía 8 °C o más, añade "ve por capas".
- **Manga (`conjunto.manga`, estilo arreglado):** corta desde 21 °C de sensación percibida (niveles 0–1), larga de 5 a 21 °C,
  enguatada por debajo de 5 °C. Si luego sube a 21 °C o más (con 8 °C de oscilación), corta debajo de las capas.
- **Alternativas:** cada prenda puede traer `alternativas` (jersey → sudadera, cárdigan…): se elige una.
- **Lluvia:** ≥ 60 % o ≥ 1 mm → paraguas imprescindible; 30–59 % → plegable opcional;
  ≥ 3 mm acumulados → calzado impermeable. Con rachas ≥ 40 km/h, en bici o si lo prefieres → chubasquero.
- **Viento:** medio ≥ 25 km/h o rachas ≥ 50 → cortavientos; rachas ≥ 70 → aviso.
- **Sol:** solo cuenta el UV de horas de día. UV ≥ 3 gafas y SPF 30; ≥ 6 SPF 50 y gorra; ≥ 8 aviso de sombra.
- **Conjunto:** por nivel de abrigo elige parte de arriba (manga corta / larga / térmica), capa media
  (sudadera, jersey, forro polar), capa exterior (chaqueta fina, cazadora, chaquetón, plumas), abajo y calzado.
  La lluvia la cambia a impermeable/chubasquero y el viento a una que corte el viento.
  Si la temperatura sube mucho, la descripción dice a qué hora y qué podrás quitarte.
- **Humedad:** no sube ni baja el abrigo (la sensación térmica ya la tiene en cuenta), cambia los tejidos:
  ≥ 80 % con frío → lana o técnico, no algodón; ≥ 65 % con calor → lino o transpirable; ≤ 30 % → hidratante.
- **Calor:** sensación ≥ 30 °C → agua y ropa clara; ≥ 35 °C → aviso.

## Suposiciones (marcadas `[SUPOSICIÓN]` en `UMBRALES`)

Todos los umbrales están en el objeto `UMBRALES` para poder afinarlos sin tocar la lógica.

1. Friolero = siente 3 °C menos; caluroso = 3 °C más.
2. En bici el viento enfría ~3 °C más; en coche se suma 1 °C.
3. Bandas de abrigo por sensación percibida: ≥27 mucho calor, 21–27 calor, 16–21 templado,
   11–16 fresco, 5–11 frío, 0–5 mucho frío, <0 frío extremo.
4. Los umbrales de lluvia, viento y calor de arriba son criterio propio, no un estándar.
   Los de UV siguen la escala de la OMS; con piel sensible bajan 1 punto.
5. Prendas de cada nivel y umbrales de humedad (`CAPAS`, `HUMEDAD`): criterio propio.
6. "Deportivo" = ropa para hacer deporte. Usa `UMBRALES.bandasDeporte` con la sensación **media** de la franja
   (≥25 tirantes, 10–25 manga corta y pantalón corto, 5–10 manga larga y mallas, 0–5 térmica y cortavientos,
   <0 enguatada), sin paraguas ni consejo de capas. Fuentes y prendas en `ropaDeportiva.ts`.
7. Las horas se comparan como hora local sin zona, igual que las devuelve Open-Meteo con `timezone=auto`.

## Tarjeta "Qué llevar" (`WhatToWear.tsx`)

`<WhatToWear hourly={data.hourly} now={data.current.time} />` en `src/app/App.tsx`.

- Hoy / Mañana (si hoy ya has vuelto, empieza en mañana).
- Deslizadores "Salgo a las… / Vuelvo a las…" (si vuelves antes de la hora de salida, cuenta como día siguiente;
  hoy solo cuentan las horas que quedan). `construirFranja` en `franja.ts`.
- Mini línea temporal con la sensación y la lluvia de cada hora fuera.
- Titular, medidor de nivel de abrigo, avisos, descripción y prendas; toca una prenda para ver el motivo.
- Pestañas Arreglado / Deportivo encima de las prendas: cambian solo la ropa, no el texto del tiempo.
- Preferencias (estilo, friolero, desplazamiento, piel sensible, chubasquero) y horas guardadas en `localStorage`
  (`zalo.queLlevar.v1`). [SUPOSICIÓN] Por defecto sales a las 8:00 y vuelves a las 20:00.
