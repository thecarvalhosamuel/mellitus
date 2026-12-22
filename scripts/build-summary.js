const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

/** Mostra no fim do build o link da pasta, o nome do arquivo e a versão. */
function printBuildSummary({ label, file, version, buildNumber }) {
  const sizeMb = (fs.statSync(file).size / 1024 / 1024).toFixed(1);
  console.log(`\n${label} pronto (${sizeMb} MB)`);
  console.log(`  Pasta:   ${pathToFileURL(path.dirname(file)).href}`);
  console.log(`  Arquivo: ${path.basename(file)}`);
  console.log(`  Versão:  ${version} (build ${buildNumber})`);
}

module.exports = { printBuildSummary };
