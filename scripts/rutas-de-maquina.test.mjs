// @ts-check
/**
 * Ningún fichero versionado lleva la ruta del disco de una persona.
 *
 * El repo es público y es una plantilla: lo que se commitea aquí lo lee
 * cualquiera y lo hereda cada web que nace con «Use this template». Una ruta
 * como la de la copia local del proyecto de referencia dice el nombre de
 * usuario de una máquina y, peor, deja en la web derivada una configuración que
 * apunta a un directorio que allí no existe — sin que nada falle. Pasó (#50):
 * la verificación de antes de publicar miraba secretos y no rutas.
 *
 * Lo que es de una máquina va en `.claude/settings.local.json`, que no se
 * commitea; el porqué y la decisión sobre el historial, en la adenda del
 * [ADR-0012](../docs/adr/0012-repo-publico-con-licencia-mit.md).
 *
 * Mira los directorios de usuario de macOS y Linux con un nombre detrás. Los
 * marcadores de la documentación (`<usuario>`, `$HOME`, `~`) no casan, y por
 * eso son la forma de escribir una ruta de ejemplo.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname } from "node:path";
import test from "node:test";

const RAIZ = dirname(import.meta.dirname);

// Escrita de modo que este fichero no case consigo mismo.
const RUTA_DE_USUARIO = "/(Users|home)/[A-Za-z0-9._-]+/";

void test("ningún fichero versionado contiene la ruta del directorio de un usuario", (t) => {
  // Sin git no hay «ficheros versionados»: una copia descargada en zip no
  // tiene nada que comprobar, y fallar ahí sería ruido.
  if (spawnSync("git", ["rev-parse", "--git-dir"], { cwd: RAIZ }).status !== 0) {
    t.skip("no es un repositorio git");
    return;
  }

  // `git grep` sale con 1 si no encuentra nada, con 0 si encuentra y con más
  // si algo fue mal; ese tercer caso no puede pasar por un verde.
  const r = spawnSync("git", ["grep", "-nIE", RUTA_DE_USUARIO], { cwd: RAIZ, encoding: "utf8" });
  assert.ok(r.status === 0 || r.status === 1, `git grep falló: ${r.stderr}`);
  assert.equal(
    r.stdout,
    "",
    "Hay rutas de la máquina de alguien en ficheros versionados. Lo que es de " +
      "tu máquina va en .claude/settings.local.json (no se commitea):\n" +
      r.stdout,
  );
});
