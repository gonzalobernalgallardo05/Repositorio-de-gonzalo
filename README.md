# App del Tiempo

Previsión del tiempo precisa que te dice qué ponerte cada día. App web instalable (PWA) hecha con React 19, Vite 8 y TypeScript, con animaciones de [Motion](https://motion.dev).

## Empezar

Necesitas Node 22 o superior.

```bash
npm install
npm run dev       # servidor de desarrollo
npm run build     # comprobación de tipos + build de producción en dist/
npm run preview   # sirve dist/ (aquí ya funciona el service worker y la instalación)
npm run lint      # oxlint
npm test          # tests con node:test (ficheros *.test.ts)
npm run icons     # regenera los iconos PWA desde public/logo.svg
```

## Estructura

```
src/
  app/          Pantalla principal (App.tsx)
  animations/   Presets de movimiento: springs, variants, MotionProvider (respeta "reducir movimiento")
  components/   Piezas visuales reutilizables: SkyBackground, GlassCard, AnimatedNumber
  theme/        Temas de cielo por tiempo y día/noche, y traducción de códigos WMO
  styles/       Tokens de diseño (colores, radios, espacios) y estilos globales
  pwa/          Aviso de "lista sin conexión" / "versión nueva"
  week/         Apartado "Esta semana": siete días desplegables con sus horas
  weather/      Cliente de Open-Meteo y hooks de previsión (en desarrollo)
  recommender/  Recomendador de ropa, TypeScript puro (en desarrollo)
```

Importa con el alias `@/` (apunta a `src/`).

## PWA

- Instalable en móvil y escritorio (manifest + iconos en `public/`).
- Funciona sin conexión: precachea la app, y las peticiones a Open-Meteo usan "red primero" con la última respuesta guardada como respaldo.
- Cuando hay una versión nueva, la app avisa y el usuario decide cuándo actualizar.
