# Lista Negra 69-B — API

Backend de [listanegra.distrito.digital](https://listanegra.distrito.digital)
(frontend en el repo `listanegra-69b`). FastAPI + Motor (MongoDB Atlas) +
pandas: descarga el listado 69-B del SAT y responde consultas por RFC.

## Endpoints

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/status` | Total de registros, fecha de actualización y oficios mapeados |
| GET | `/buscar/{rfc}` | Registros del RFC en el listado |
| GET | `/oficio/{num}` | URL del oficio y del anexo en PDF (o la página del SAT) |
| POST | `/actualizar-oficios` | Vuelve a leer la página del SAT y **suma** los oficios nuevos a los mapas (también corre en cada arranque). Requiere la cabecera `X-Actualizar-Token` |
| POST | `/actualizar` | Descarga el listado y los oficios en segundo plano. Requiere la cabecera `X-Actualizar-Token` |

## Deploy en Render

Desde dic-2026 corre en **Render** (servicio web gratis). Antes estaba en
Railway, que se dio de baja al vencer la prueba.

1. Render → **New** → **Blueprint** → repo `listanegra-api`. Render lee
   `render.yaml`.
2. Pide `MONGO_URI` (connection string de Atlas). `ACTUALIZAR_TOKEN` lo genera
   Render solo.
3. Cada push a `main` vuelve a desplegar.

El plan gratis **duerme el servicio tras 15 min sin peticiones**; la primera
consulta tarda ~30-60 s. La página llama a `/status` al abrir, así que suele
estar despierto cuando el usuario termina de escribir el RFC.

## Actualización semanal (`cron/`)

Con el servicio dormido el scheduler interno (lunes 2 y 3 am) no corre. Por
eso un Cloudflare Worker (`cron/worker.js`, `listanegra-cron`) lo despierta los
lunes a las 08:00 UTC (2 am en CDMX) y llama a `POST /actualizar`.

```
cd cron
npx wrangler deploy
npx wrangler secret put ACTUALIZAR_TOKEN   # el mismo valor que en Render
```

Si cambia la URL de Render, ajustar `API_URL` en `cron/wrangler.toml`.

Protecciones de la actualización: si el SAT responde con error o el CSV trae
menos de 1,000 registros, se conserva la base actual. La carga va a una
colección temporal que se renombra al final.

## Desarrollo local

```
pip install -r requirements.txt
MONGO_URI="mongodb+srv://..." uvicorn main:app --reload
```

`MONGO_URI` es obligatorio (sin él el cliente de Mongo no arranca). Si Mongo no
responde al arrancar, la API sube igual y lo registra en el log.

El frontend vive en el repo `listanegra-69b`. (Hasta dic-2026 había aquí un
`index.html` que era una copia vieja de `main.py`; se borró. Queda en el historial de git.)
