/**
 * Genera el informe técnico de las 4 métricas DORA a partir del
 * historial de GitHub Actions y de los Pull Requests del repositorio.
 */
const fs = require('fs');

const REPO = process.env.GITHUB_REPOSITORY;
const TOKEN = process.env.GITHUB_TOKEN;
const RAMA = process.env.DORA_BRANCH || 'main';
const WORKFLOW = process.env.DORA_WORKFLOW || 'ci.yml';
const DIAS = Number(process.env.DORA_DAYS || 30);

if (!REPO || !TOKEN) {
  console.error('Faltan las variables GITHUB_REPOSITORY y GITHUB_TOKEN.');
  process.exit(1);
}

async function api(ruta) {
  const res = await fetch(`https://api.github.com${ruta}`, {
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status} en ${ruta}`);
  return res.json();
}

const ms = (iso) => Date.parse(iso);

function duracion(total) {
  if (total == null || Number.isNaN(total)) return 'Sin datos';
  const min = Math.round(total / 60000);
  if (min < 60) return `${min} min`;
  const horas = total / 3600000;
  if (horas < 48) return `${horas.toFixed(1)} h`;
  return `${(horas / 24).toFixed(1)} días`;
}

function mediana(lista) {
  if (!lista.length) return null;
  const s = [...lista].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Ejecuciones terminadas del workflow de CI sobre la rama principal. */
async function corridas(desde) {
  const todas = [];
  for (let pagina = 1; pagina <= 10; pagina++) {
    const q = new URLSearchParams({
      branch: RAMA, event: 'push', status: 'completed',
      created: `>=${desde}`, per_page: '100', page: String(pagina),
    });
    const data = await api(`/repos/${REPO}/actions/workflows/${WORKFLOW}/runs?${q}`);
    todas.push(...data.workflow_runs);
    if (data.workflow_runs.length < 100) break;
  }
  return todas.filter((r) => ['success', 'failure'].includes(r.conclusion));
}

/** Fecha del primer commit del cambio (del PR asociado o del propio commit). */
async function primerCommit(corrida) {
  const fechas = [];
  const prs = await api(`/repos/${REPO}/commits/${corrida.head_sha}/pulls`);
  for (const pr of prs) {
    const commits = await api(`/repos/${REPO}/pulls/${pr.number}/commits?per_page=100`);
    commits.forEach((c) => fechas.push(ms(c.commit.author.date)));
  }
  if (!fechas.length) {
    fechas.push(ms((corrida.head_commit && corrida.head_commit.timestamp) || corrida.created_at));
  }
  return Math.min(...fechas);
}

async function main() {
  const desde = new Date(Date.now() - DIAS * 86400000).toISOString().slice(0, 10);
  const runs = (await corridas(desde)).sort((a, b) => ms(a.created_at) - ms(b.created_at));
  const exitosas = runs.filter((r) => r.conclusion === 'success');
  const fallidas = runs.filter((r) => r.conclusion === 'failure');

  // 1. Frecuencia de despliegue
  const frecuencia = exitosas.length / (DIAS / 7);

  // 2. Lead Time for Changes (primer commit -> CI exitoso en main)
  const leadTimes = [];
  for (const r of exitosas) {
    leadTimes.push(ms(r.updated_at) - (await primerCommit(r)));
  }

  // 3. Tasa de fallos en cambios
  const tasaFallos = runs.length ? (fallidas.length / runs.length) * 100 : null;

  // 4. MTTR (fallo -> siguiente ejecución exitosa)
  const restauraciones = [];
  let caida = null;
  for (const r of runs) {
    if (r.conclusion === 'failure' && !caida) caida = r;
    else if (r.conclusion === 'success' && caida) {
      restauraciones.push(ms(r.updated_at) - ms(caida.updated_at));
      caida = null;
    }
  }
  const mttr = restauraciones.length
    ? restauraciones.reduce((a, b) => a + b, 0) / restauraciones.length
    : null;

  const fecha = new Date().toLocaleString('es-CO', { timeZone: 'America/Bogota' });
  const informe = `# Informe técnico de métricas DORA

**Repositorio:** ${REPO}
**Rama analizada:** ${RAMA}
**Periodo:** últimos ${DIAS} días (desde ${desde})
**Generado:** ${fecha}

## Resumen

| Métrica | Resultado |
|---|---|
| Frecuencia de despliegue | ${frecuencia.toFixed(2)} por semana (${exitosas.length} despliegues en ${DIAS} días) |
| Tiempo de entrega (Lead Time), mediana | ${duracion(mediana(leadTimes))} |
| Tasa de fallos en cambios | ${tasaFallos === null ? 'Sin datos' : tasaFallos.toFixed(1) + '% (' + fallidas.length + ' de ' + runs.length + ' ejecuciones)'} |
| Tiempo medio de restauración (MTTR) | ${restauraciones.length ? duracion(mttr) + ' (' + restauraciones.length + ' incidentes resueltos)' : 'Sin incidentes en el periodo'} |
${caida ? '\n> Atención: hay un fallo reciente sin restaurar (ejecución #' + caida.run_number + ').\n' : ''}
## Metodología

- **Fuente de datos:** API de GitHub (ejecuciones del workflow \`${WORKFLOW}\`, Pull Requests y commits).
- **Despliegue:** ejecución exitosa del pipeline de CI sobre \`${RAMA}\`.
- **Lead Time:** tiempo desde el primer commit del cambio (o de su Pull Request) hasta que el pipeline termina con éxito en \`${RAMA}\`.
- **Tasa de fallos:** ejecuciones fallidas sobre el total de ejecuciones en \`${RAMA}\`.
- **MTTR:** tiempo desde una ejecución fallida hasta la siguiente ejecución exitosa.
`;

  fs.writeFileSync('informe-dora.md', informe);
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, informe);
  }
  console.log(informe);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});