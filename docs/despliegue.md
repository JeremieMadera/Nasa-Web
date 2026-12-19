# Despliegue gratis: Vercel + Render + Neon

| Parte | Servicio | Configuración en el repo |
|---|---|---|
| Web (archivos estáticos de Vite) | Vercel, plan Hobby | `vercel.json` |
| API (Express, imagen Docker) | Render, Web Service gratis | `render.yaml` |
| PostgreSQL | Neon, plan Free | `apps/api/prisma.config.ts` (`DIRECT_URL`) |
| Migraciones y datos de los planetas | GitHub Actions | `.github/workflows/migrate.yml` |

El navegador solo habla con el dominio de Vercel: Vercel reenvía `/api/*` a la API en Render (un *rewrite*), igual que hacen Vite en
desarrollo y nginx en Docker. Así no hay CORS y la cookie de sesión es del mismo dominio que la web.

```
Navegador ──> Vercel (web) ──/api/*──> Render (API) ──> Neon (PostgreSQL)
```

## 1. Neon: la base de datos

1. Crea un proyecto en [neon.com](https://neon.com) en la región **AWS US East (N. Virginia)**, cerca de la API en Render.
2. En **Connect**, copia dos cadenas de conexión:
   - **Pooled** (con *Connection pooling* activado; el host termina en `-pooler`): la usa la API. La llamaremos `DATABASE_URL`.
   - **Directa** (sin pooling): solo para las migraciones. La llamaremos `DIRECT_URL`.

## 2. Migraciones y planetas

Elige una de las dos formas; las dos son seguras de repetir (las migraciones aplicadas se saltan y los planetas se actualizan).

**Con GitHub Actions (recomendado).** En GitHub, *Settings → Secrets and variables → Actions*, crea los secretos
`NEON_DATABASE_URL` (pooled) y `NEON_DIRECT_URL` (directa). Luego, en *Actions → Migrate production database → Run workflow*.
A partir de ahí se ejecuta solo cada vez que llegue a `main` un cambio en `apps/api/prisma/`.

**Desde tu máquina**, una vez:

```bash
DATABASE_URL="<pooled>" DIRECT_URL="<directa>" npm run db:deploy
```

Las variables de la terminal tienen prioridad sobre `apps/api/.env`, así que no toca tu base local.

## 3. Render: la API

1. En [render.com](https://render.com): *New → Blueprint* y elige este repositorio. Render lee `render.yaml`.
2. Rellena las variables que pide:
   - `DATABASE_URL`: la cadena **pooled** de Neon.
   - `NASA_API_KEY`: tu clave de [api.nasa.gov](https://api.nasa.gov).
   - `JWT_SECRET` lo genera Render solo.
3. Cuando termine, abre `https://<tu-servicio>.onrender.com/api/health`; debe responder `"status": "success"`.
4. Si Render no pudo darte el nombre `nasa-explorer-api` (la URL es otra), cambia la URL del primer *rewrite* en `vercel.json`.

## 4. Vercel: la web

1. En [vercel.com](https://vercel.com): *Add New → Project* e importa este repositorio.
2. Deja el *Root Directory* en la raíz del repositorio: `vercel.json` ya indica la instalación, el build y la carpeta de salida.
3. No hace falta ninguna variable de entorno: la web no guarda secretos.
4. Despliega y abre la URL de Vercel. Prueba `https://<tu-web>.vercel.app/api/health`: si responde, el *rewrite* funciona.

Cada push a `main` despliega de nuevo la web (Vercel) y la API (Render); cada PR recibe una vista previa en Vercel, que usa la API de
producción.

## Límites del plan gratis

- **La API se duerme** tras 15 minutos sin visitas; la primera petición después tarda unos 30 a 60 segundos. Si falla mientras
  despierta, el botón *Reintentar* de cada sección vuelve a pedirla.
- **Neon** da 1 GB por proyecto y unas 400 horas al mes de cómputo pequeño; se suspende solo cuando no hay consultas.
- **Vercel Hobby** es para uso no comercial.
- **Orden del despliegue:** Render no ejecuta las migraciones antes de arrancar (eso es de pago). Si un cambio de esquema y el código
  que lo usa llegan juntos, la API nueva puede arrancar unos segundos antes de que termine la migración.

## Comprobar después del primer despliegue

- **IP real de los usuarios:** `TRUST_PROXY=2` (en `render.yaml`) supone dos proxies delante de la API: Vercel y Render. Si el límite
  de peticiones salta para todos a la vez, es que la API ve la IP del proxy y no la del usuario: ajusta `TRUST_PROXY` en Render.
- **Sesión:** crea una cuenta y recarga la página: debes seguir dentro.
