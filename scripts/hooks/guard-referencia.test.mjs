// @ts-check
/**
 * El freno de la referencia, probado por su seam: el JSON que Claude Code le
 * pasa por la entrada estándar y el código con el que sale (2 bloquea, 0 deja
 * pasar). El porqué del hook, en su cabecera y en la sección `ANDAMIO
 * TEMPORAL` de `AGENTS.md`; se borra con ella al estrenar la plantilla.
 *
 * La referencia es un directorio inventado: el hook solo compara texto, así
 * que no hace falta que exista, y ninguna prueba escribe en él.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const HOOK = join(import.meta.dirname, "guard-referencia.sh");
const REF = "/srv/referencia-de-prueba/web";

/**
 * Corre el hook con `comando` como el Bash que el agente quiere ejecutar.
 * `env` sustituye por completo a `PORTFOLIO_REF_PATH` y `CLAUDE_PROJECT_DIR`:
 * lo que no se pase, no existe, para que el entorno de quien corre las pruebas
 * no cambie el resultado.
 * @param {string} comando
 * @param {{ PORTFOLIO_REF_PATH?: string, CLAUDE_PROJECT_DIR?: string }} env
 */
function hook(comando, env) {
  const { PORTFOLIO_REF_PATH: _ref, CLAUDE_PROJECT_DIR: _dir, ...base } = process.env;
  const r = spawnSync(HOOK, {
    input: JSON.stringify({ tool_input: { command: comando } }),
    env: { ...base, ...env },
    encoding: "utf8",
  });
  return r.status;
}

const conRef = { PORTFOLIO_REF_PATH: REF };

void test("bloquea una escritura sobre la ruta de la referencia", () => {
  assert.equal(hook(`rm -rf ${REF}/dist`, conRef), 2);
});

void test("deja pasar una lectura de la referencia", () => {
  assert.equal(hook(`cat ${REF}/package.json`, conRef), 0);
});

void test("bloquea una escritura que nombra la referencia por su variable", () => {
  // Es la forma en que la nombran los documentos, así que es la que escribe
  // un agente: el texto del comando no contiene la ruta, solo la variable.
  assert.equal(hook('touch "$PORTFOLIO_REF_PATH/x"', conRef), 2);
  assert.equal(hook("git -C ${PORTFOLIO_REF_PATH} commit -m x", conRef), 2);
});

void test("deja pasar una lectura que nombra la referencia por su variable", () => {
  assert.equal(hook('ls "$PORTFOLIO_REF_PATH/src"', conRef), 0);
});

void test("sin ruta configurada no hay nada que proteger y todo pasa", () => {
  const vacio = mkdtempSync(join(tmpdir(), "guard-"));
  try {
    assert.equal(hook(`rm -rf ${REF}/dist`, { CLAUDE_PROJECT_DIR: vacio }), 0);
  } finally {
    rmSync(vacio, { recursive: true, force: true });
  }
});

void test("sin la variable, lee la ruta del settings.local.json del proyecto", () => {
  const proyecto = mkdtempSync(join(tmpdir(), "guard-"));
  try {
    mkdirSync(join(proyecto, ".claude"));
    writeFileSync(
      join(proyecto, ".claude", "settings.local.json"),
      JSON.stringify({ env: { PORTFOLIO_REF_PATH: REF } }),
    );
    assert.equal(hook(`rm -rf ${REF}/dist`, { CLAUDE_PROJECT_DIR: proyecto }), 2);
    assert.equal(hook(`cat ${REF}/package.json`, { CLAUDE_PROJECT_DIR: proyecto }), 0);
  } finally {
    rmSync(proyecto, { recursive: true, force: true });
  }
});
