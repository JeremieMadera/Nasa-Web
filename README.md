# Space Explorer · Qué ver en el cielo esta noche

**Te dice qué ver en el cielo esta noche desde tu ubicación y explica, en palabras simples, qué está pasando cerca de la Tierra.**

![Esta noche en Santiago: veredicto, recomendación y nubosidad hora a hora](docs/screenshots/esta-noche.png)

## El problema

Mirar el cielo parece simple, pero para hacerlo bien hay que juntar cosas que viven en sitios distintos: qué planetas están sobre el
horizonte y a qué hora, en qué fase está la Luna, cuándo pasa la Estación Espacial y, sobre todo, si va a estar nublado. Las apps de
astronomía suelen dar mapas estelares llenos de datos; las del clima no saben nada del cielo nocturno.

Lo mismo pasa con los asteroides: las noticias hablan de rocas "potencialmente peligrosas" que pasan "cerca", y las cifras oficiales
(millones de km, unidades astronómicas, magnitud absoluta) no ayudan a entender si hay que preocuparse.

**Para quién:** cualquier persona curiosa, familias, docentes y aficionados que empiezan, sin telescopio ni conocimientos previos.
La app responde dos preguntas:

1. **¿Vale la pena salir a mirar esta noche, a qué hora y hacia dónde?** Cruza el cielo calculado para tu ubicación con la nubosidad
   prevista y lo resume en una frase: *"Buena noche para observar entre las 22 y las 02 h"* o *"Nublado, mejor el jueves"*.
2. **¿Qué está pasando cerca de la Tierra?** Toma los asteroides que sigue la NASA y los traduce a comparaciones cotidianas:
   *"pasa a 17 veces la distancia de la Luna"*, *"como dos canchas de fútbol"*, sin alarmismo.

## Capturas

| Qué mirar y hacia dónde | Los próximos días |
|---|---|
| ![Planetas visibles con dirección y altura, Luna, Sol y pasos de la Estación Espacial](docs/screenshots/que-mirar.png) | ![Las siete noches siguientes con su veredicto, nubosidad y fase de la Luna](docs/screenshots/proximos-dias.png) |

| En el móvil | Lo que pasa cerca |
|---|---|
| ![La página Esta noche en un teléfono](docs/screenshots/esta-noche-movil.png) | ![Tarjetas de asteroides con distancia, tamaño y velocidad comparados y el riesgo explicado](docs/screenshots/asteroides.png) |

## Qué hace

**Esta noche** (página de inicio)

- Ubicación por **geolocalización del navegador** o **búsqueda de ciudad**; se recuerda en el navegador, redondeada a ~1 km.
- **Veredicto** de la noche (Excelente, Buena, Regular, Nublado, Sin oscuridad, Sin pronóstico) con símbolo y texto, nunca solo color.
- **Nubosidad hora a hora** del atardecer al amanecer, con las horas de noche cerrada sombreadas y la mejor ventana marcada; también como tabla.
- **Qué mirar**: los planetas visibles a simple vista con horario, dirección en palabras ("hacia el noroeste") y altura ("a media altura,
  43°"); la Luna (fase, iluminación, salida y puesta, y si molesta para observar); el Sol y las horas de cielo oscuro; y los **pasos
  visibles de la Estación Espacial** con hora y dirección de aparición y desaparición.
- **Próximos días**: las 7 noches siguientes, cada una con su veredicto; se puede abrir cualquiera o elegir otra fecha.
- **Mis lugares** (con cuenta): guardar lugares de observación y cambiar entre ellos con un toque.

**Lo que pasa cerca** (asteroides)

- Los asteroides de la semana (NASA NeoWs) explicados: distancia en distancias lunares, tamaño frente a objetos conocidos, velocidad
  como "de la Tierra a la Luna en 5 horas", y el riesgo en lenguaje simple ("Vigilado de cerca, no peligroso hoy").
- Deja claro que casi ningún asteroide cercano es visible a simple vista.
- **Seguir asteroides** (con cuenta) y, para quien quiera las cifras exactas, el gráfico y la tabla completos.

**Explorar más**: las secciones originales del proyecto (Sistema Solar en 3D, imagen astronómica del día, la Tierra desde el espacio y
fotos de los rovers de Marte), ahora secundarias. Cada planeta visible enlaza a su ficha en Sistema Solar.

## Tecnologías

| Capa | Herramientas |
|---|---|
| Frontend | React 19, React Router, TypeScript, Vite, Tailwind CSS 4, three.js (Sistema Solar), Leaflet (mapa de eventos) |
| Backend | Node.js 24, Express 5, TypeScript, Zod, Prisma 7, PostgreSQL 17 |
| Cálculo del cielo | [Astronomy Engine](https://github.com/cosinekitty/astronomy) (Sol, Luna, planetas) y [satellite.js](https://github.com/shashwatak/satellite-js) (órbita SGP4 de la ISS) |
| Datos externos | [Open-Meteo](https://open-meteo.com/) (nubosidad y búsqueda de ciudades, sin API key), [CelesTrak](https://celestrak.org/) (órbita de la ISS), [NASA Open APIs](https://api.nasa.gov/) (asteroides, imágenes) |
| Tests | Vitest, Supertest (API contra PostgreSQL real), Testing Library (web en jsdom), axe-core (accesibilidad) |
| Infraestructura | Docker / Docker Compose, nginx, GitHub Actions |

## Arquitectura

```mermaid
flowchart LR
  subgraph Navegador
    W["Web (React + Vite)<br/>apps/web"]
  end
  subgraph Servidor
    A["API (Express)<br/>apps/api"]
    S["Motor del cielo<br/>src/sky (cálculo local)"]
    C["Caché en 2 niveles<br/>memoria + tabla ApiCache"]
    DB[("PostgreSQL<br/>usuarios, favoritos,<br/>lugares, caché")]
  end
  OM["Open-Meteo<br/>nubes y ciudades"]
  CT["CelesTrak<br/>órbita ISS"]
  NASA["NASA Open APIs<br/>asteroides, imágenes"]

  W -- "/api/*" --> A
  A --> S
  A --> C
  C --> DB
  A --> DB
  C -.-> OM
  C -.-> CT
  C -.-> NASA
```

- **Monorepo** con npm workspaces: `apps/api`, `apps/web` y `packages/shared` (tipos compartidos y las comparaciones de asteroides, que
  son funciones puras).
- **El navegador solo habla con nuestra API.** Las llamadas externas (y la API key de la NASA) viven en el servidor y pasan por una caché
  en dos niveles: memoria y la tabla `ApiCache` de PostgreSQL, que sobrevive a reinicios. El clima se cachea 1 hora, la órbita de la ISS
  6 horas y las búsquedas de ciudades 7 días.
- **El cielo se calcula, no se descarga.** `apps/api/src/sky` usa Astronomy Engine y satellite.js; siete noches completas se calculan en
  unos 40 ms, así que no se cachean.
- **La recomendación es una función pura** (`src/sky/recommend.ts`): mira solo las horas de noche cerrada (Sol 12° o más bajo el
  horizonte). Con 2 horas seguidas o más de nubosidad ≤ 30 % la noche es *buena* (*excelente* si además la Luna no molesta); con claros
  más cortos o nubosidad ≤ 60 %, *regular*; si no, *nublado*, y sugiere la mejor de las noches siguientes.
- **Si una fuente falla, la app sigue.** Sin clima, se muestra el cielo con "sin pronóstico" (usando la zona horaria del navegador);
  sin CelesTrak, todo menos la ISS.
- **Privacidad:** las coordenadas se redondean a 2 decimales (~1 km) en el navegador, antes de llamar a Open-Meteo y antes de guardar un
  lugar. La ubicación exacta no sale del navegador ni se almacena.

### API

| Método y ruta | Qué hace |
|---|---|
| `GET /api/tonight?lat=&lon=[&date=][&tz=]` | Cielo de la noche, nubes por hora, pasos de la ISS, 7 noches y la frase de recomendación |
| `GET /api/places?q=` | Busca ciudades (coordenadas y zona horaria) |
| `GET /api/neo?start=&end=` | Asteroides que pasan cerca (máximo 7 días) |
| `GET · POST /api/sites`, `DELETE /api/sites/:id` | Mis lugares de observación (con sesión; máximo 20) |
| `GET · POST /api/favorites`, `DELETE /api/favorites/:type/:id` | Favoritos y asteroides seguidos (con sesión) |
| `POST /api/auth/register · login · logout`, `GET /api/auth/me` | Cuentas: bcrypt y sesión en cookie httpOnly firmada (JWT) |
| `GET /api/planets`, `/api/apod`, `/api/earth/*`, `/api/mars/*` | Secciones de "Explorar más" |

## Cómo correrlo localmente

Requisitos: **Node.js 24** y **Docker** (para PostgreSQL).

```bash
# 1. Dependencias (también genera el cliente de Prisma)
npm install

# 2. Variables de entorno de la API
cp .env.example apps/api/.env
#   NASA_API_KEY: gratis en https://api.nasa.gov (DEMO_KEY funciona, con muy pocas peticiones por hora)
#   JWT_SECRET:   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# 3. Base de datos (PostgreSQL en el puerto 5433), migraciones y datos de los planetas
npm run db:up
npm run db:migrate
npm run db:seed

# 4. API (http://localhost:3000) y web (http://localhost:5173) a la vez
npm run dev
```

Abre http://localhost:5173, permite la ubicación o busca tu ciudad. Open-Meteo y CelesTrak no necesitan claves.

## Cómo correrlo con Docker

Levanta todo (PostgreSQL, migraciones, API y web servida por nginx) con un comando:

```bash
cp .env.example apps/api/.env   # y completa NASA_API_KEY y JWT_SECRET
npm run app:up                  # docker compose --profile app up -d --build
```

Abre http://localhost:8080. El contenedor `migrate` aplica las migraciones y los datos iniciales antes de que arranque la API.
Para detenerlo: `npm run app:down`.

## Despliegue

Gratis con Vercel (web), Render (API) y Neon (PostgreSQL); la configuración está en `vercel.json`, `render.yaml` y
`.github/workflows/migrate.yml`. Paso a paso en [docs/despliegue.md](docs/despliegue.md).

## Tests

```bash
npm run db:up        # los tests de la API usan una base propia, nasa_explorer_test, que se crea sola
npm test             # API (Vitest + Supertest contra PostgreSQL) y web (Vitest + Testing Library en jsdom)
npm run typecheck    # TypeScript de las tres partes, incluidos los tests
```

Qué cubren, entre otras cosas:

- **Motor del cielo** (`apps/api/test/sky.test.ts`): zonas horarias y horario de verano, salida y puesta del Sol en Santiago contra
  valores de referencia, sol de medianoche en Tromsø, noches que no oscurecen del todo y pasos de la ISS con una órbita fija.
- **Recomendación** (`recommend.test.ts`): noche despejada, nublada, con Luna brillante, una sola hora clara, los límites de 30 % y 60 %,
  sin pronóstico y la frase resultante.
- **Rutas nuevas** (`tonight.test.ts`, `sites.test.ts`): Open-Meteo y CelesTrak simulados, coordenadas redondeadas, caché, caída de cada
  fuente, validación, límites y privacidad entre usuarios.
- **Comparaciones de asteroides** (`apps/web/src/lib/compare.test.ts`): cada umbral de distancia, tamaño y velocidad y el tono de los textos de riesgo.
- **Páginas** (`apps/web/src/pages/*.test.tsx`): flujos completos (buscar ciudad, cambiar de noche, guardar lugares, seguir asteroides)
  y una revisión automática de accesibilidad con axe-core.

El CI (GitHub Actions) corre typecheck, tests y build en cada pull request, y construye las dos imágenes de Docker.

## Accesibilidad y diseño responsive

- Todo se usa con teclado, con foco visible y un enlace "Saltar al contenido"; al elegir un lugar, el foco pasa a la recomendación.
- Los estados nunca dependen solo del color (símbolo y texto en veredictos, forma en los asteroides) y los gráficos tienen alternativa en
  texto o tabla.
- Se respeta "reducir movimiento" del sistema.
- Las páginas se auditaron con axe-core en Chrome real, en escritorio y móvil, incluido el contraste de color; los tests repiten la
  auditoría (salvo el contraste, que jsdom no puede medir) en cada cambio.

## Estructura

```
apps/
  api/            Express + Prisma
    prisma/       esquema, migraciones y datos de los planetas
    src/sky/      motor del cielo, recomendación y fuentes externas
    src/routes/   rutas de la API
    test/         tests de la API
  web/            React + Vite
    src/components/tonight/   página "Esta noche"
    src/components/neo/       asteroides
packages/
  shared/         tipos compartidos y comparaciones de asteroides
docs/screenshots/ capturas de este README
```

## Créditos de datos

Clima: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0). Órbita de la ISS: [CelesTrak](https://celestrak.org/). Posiciones del Sol, la
Luna y los planetas: [Astronomy Engine](https://github.com/cosinekitty/astronomy). Asteroides, imagen del día, imágenes de la Tierra y de
Marte: [NASA Open APIs](https://api.nasa.gov/) y los sitios públicos de la NASA. Proyecto independiente, sin afiliación con la NASA.
