#!/usr/bin/env node
/**
 * Gera o IPA para iPhone com o EAS Build (npm run ipa).
 *
 *   Windows/Linux → compila na nuvem da Expo (o código do projeto é enviado) e baixa o IPA.
 *   macOS         → compila na própria máquina (exige Xcode, CocoaPods e Fastlane).
 *
 * O iOS só compila em macOS, por isso não há build local no Windows.
 * Requisitos: conta Expo (npx eas-cli login) e conta paga do Apple Developer para assinar.
 * O perfil "preview" do eas.json gera um IPA ad hoc: instala só nos iPhones cadastrados
 * (npx eas-cli device:create), não serve para a App Store.
 * Na primeira vez, o EAS pergunta sobre o projeto e as credenciais: rode em um terminal interativo.
 */
/* global __dirname */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { printBuildSummary } = require('./build-summary');

const ROOT = path.resolve(__dirname, '..');
const EAS = 'npx --yes eas-cli@latest';
const PROFILE = 'preview';

function run(command, { capture = false } = {}) {
  console.log(`\n> ${command}`);
  const result = spawnSync(command, {
    cwd: ROOT,
    shell: true,
    encoding: 'utf8',
    stdio: capture ? ['inherit', 'pipe', 'inherit'] : 'inherit',
  });
  if (result.status !== 0) throw new Error(`Falhou: ${command}`);
  return result.stdout;
}

/** Compila na nuvem, espera terminar e baixa o IPA gerado. */
async function buildInCloud(target) {
  const startedAt = Date.now();
  run(`${EAS} build --platform ios --profile ${PROFILE} --wait`);

  const output = run(
    `${EAS} build:list --platform ios --build-profile ${PROFILE} --status finished --limit 1 --json --non-interactive`,
    { capture: true },
  );
  const [build] = JSON.parse(output);
  const url = build?.artifacts?.applicationArchiveUrl ?? build?.artifacts?.buildUrl;
  // Folga de 5 min para diferença de relógio; evita baixar o IPA de um build antigo.
  if (!url || Date.parse(build.createdAt) < startedAt - 5 * 60 * 1000) {
    throw new Error('O build terminou, mas o IPA não foi encontrado. Veja em https://expo.dev.');
  }

  console.log('\nBaixando o IPA...');
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Falha ao baixar o IPA (HTTP ${response.status}): ${url}`);
  fs.writeFileSync(target, new Uint8Array(await response.arrayBuffer()));
}

async function main() {
  const { expo } = JSON.parse(fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8'));
  const dist = path.join(ROOT, 'dist');
  fs.mkdirSync(dist, { recursive: true });
  const target = path.join(dist, `mellitus-${expo.version}.ipa`);

  if (process.platform === 'darwin') {
    run(`${EAS} build --platform ios --profile ${PROFILE} --local --output "${target}"`);
  } else {
    await buildInCloud(target);
  }

  printBuildSummary({ label: 'IPA', file: target, version: expo.version, buildNumber: expo.ios.buildNumber });
}

main().catch((error) => {
  console.error(`\n${error.message}`);
  process.exit(1);
});
