# src/weather — previsión con Open-Meteo

Capa de datos de la app (sin clave de API). No pinta nada: la UI la consume.

## Uso

```tsx
import { useGeolocation, useForecast, upcomingHours, describeWeather } from "@/weather";

const { place, status: geo, locate, setPlace } = useGeolocation();
const { data, status, error, refresh } = useForecast(place);

data?.current;              // ahora mismo
upcomingHours(data, 24);    // próximas 24 h
data?.daily;                // 7-8 días
describeWeather(code);      // { label: "Lluvia débil", icon: "rain" }
```

Buscador de lugares: `searchPlaces("Sevilla")` → `Place[]`, y `setPlace(place)`.

## Precisión: mezcla de modelos

Cada petición pide a la vez:

| Modelo | Qué es | Peso |
|---|---|---|
| `best_match` | El de más resolución para el punto (en España, AROME / ICON-D2 los primeros días) | 3 |
| `ecmwf_ifs` | ECMWF IFS HRES 9 km | 2 |
| `knmi_seamless`, `dmi_seamless` | HARMONIE-AROME Europa 2 km (misma familia que el HARMONIE de AEMET) | 1 |

Open-Meteo no ofrece el HARMONIE propio de AEMET; los HARMONIE-AROME de KNMI y DMI cubren la península.

- Temperatura, sensación, viento, humedad, UV y lluvia: media ponderada.
- Estado del cielo y día/noche: el del modelo con más peso.
- Dirección del viento: media circular.
- `confidence` (0-1) por hora y día: baja cuando los modelos discrepan en temperatura o en si llueve.
- Los datos diarios se calculan desde las horas ya mezcladas, para que cuadren.
- Si la API rechaza algún modelo (400), reintenta con `best_match + ecmwf_ifs025` y luego sin modelos.

## Caché

La última previsión se guarda en `localStorage` y se muestra al instante. Se renueva si tiene más de 30 min, al volver a la pestaña y cada 30 min.

Unidades: °C, mm, km/h, %.
