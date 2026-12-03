import { spawnSync } from 'node:child_process';

const value = process.env.API_ORIGIN;
let origin;
try {
  origin = new URL(value);
} catch {
  console.error('API_ORIGIN deve essere un URL HTTPS valido del backend Render.');
  process.exit(1);
}

if (
  origin.protocol !== 'https:' ||
  origin.username ||
  origin.password ||
  origin.pathname !== '/' ||
  origin.search ||
  origin.hash
) {
  console.error('API_ORIGIN deve contenere solo l’origine HTTPS del backend, senza percorso o credenziali.');
  process.exit(1);
}

const result = spawnSync(
  process.execPath,
  [
    'node_modules/@angular/cli/bin/ng.js',
    'build',
    `--define=__CALCETTO_API_ORIGIN__=${JSON.stringify(origin.origin)}`,
  ],
  { stdio: 'inherit' },
);

if (result.error) {
  console.error('Impossibile avviare la build Angular:', result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
