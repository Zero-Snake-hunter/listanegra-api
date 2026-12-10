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

export default {
  async scheduled(event, env, ctx) {
    await actualizar(env);
  },
};
