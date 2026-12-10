// Cron semanal de Lista Negra 69-B (Cloudflare Worker).
// En el plan gratis de Render la API duerme y su scheduler interno no corre,
// así que este Worker la despierta y le pide actualizar el listado del SAT.
// Secreto: ACTUALIZAR_TOKEN (el mismo valor que en Render).

async function despertar(api) {
  // El primer GET puede tardar ~30-60 s mientras Render levanta el servicio.
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(`${api}/status`, { signal: AbortSignal.timeout(90_000) });
      if (r.ok) return true;
    } catch (e) {
      console.log(`despertar intento ${i + 1}: ${e}`);
    }
  }
  return false;
}

async function actualizar(env) {
  const api = env.API_URL.replace(/\/$/, "");
  if (!(await despertar(api))) throw new Error("La API no despertó");
  const r = await fetch(`${api}/actualizar`, {
    method: "POST",
    headers: { "X-Actualizar-Token": env.ACTUALIZAR_TOKEN },
  });
  const cuerpo = await r.text();
  console.log(`POST /actualizar → ${r.status} ${cuerpo}`);
  if (r.status !== 202) throw new Error(`Respuesta inesperada: ${r.status}`);
}

// Ping cada 10 min: Render gratis duerme tras 15 min sin tráfico; así la
// primera consulta del día no tarda ~1 min. No falla el cron si la API no responde.
// Solo de 12:00 a 05:59 UTC (06:00-23:59 en Ciudad de México): de noche deja dormir
// a Render y ahorra ~180 h/mes de las 750 gratis.
const CRON_PING = "*/10 0-5,12-23 * * *";

async function ping(env) {
  const api = env.API_URL.replace(/\/$/, "");
  try {
    const r = await fetch(`${api}/status`, { signal: AbortSignal.timeout(90_000) });
    console.log(`ping /status → ${r.status}`);
  } catch (e) {
    console.log(`ping falló: ${e}`);
  }
}

export default {
  async scheduled(event, env, ctx) {
    if (event.cron === CRON_PING) {
      await ping(env);
      return;
    }
    await actualizar(env);
  },
};
