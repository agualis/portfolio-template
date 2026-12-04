# ADR-0012 — El repo es público con licencia MIT, y por eso `main` se puede proteger

Status: Accepted (2026-12-04)
Owner: desarrollador

## Contexto

Tres cosas que parecían independientes y eran una sola decisión.

**No había licencia.** El repo nació sin fichero de licencia, que en derecho de
autor no significa «haz lo que quieras» sino lo contrario: sin licencia son
**todos los derechos reservados**. Mientras el repo fuese privado y de un solo
autor eso no se notaba. En algo que se llama *template* —marcado además con
`isTemplate: true` y con un README escrito en segunda persona para un
desconocido («tu cliente», «tu web», «Use this template crea tu repo»)— es una
contradicción: el repo invitaba a copiarlo y el silencio legal lo prohibía.

**No se podía proteger `main`.** Las dos APIs que hacen falta —rulesets y branch
protection— respondían lo mismo:

```
403: Upgrade to GitHub Pro or make this repository public to enable this feature.
```

El repo era privado en plan gratuito, así que la disciplina de trabajar por pull
request no la sostenía nada más que la costumbre. Y aquí el push directo no es
una travesura de estilo: **`main` publica** (`deploy.yml`, `on: push: branches:
[main]`). Un push distraído despliega.

**Las dos salidas eran la misma decisión, y no había una tercera.** Hacer el
repo público da las reglas gratis y obliga a poner licencia. Pagar GitHub Pro da
las reglas y deja la licencia como asunto aparte. Nada más protege la rama.

Lo que decidió el empate no fue el precio, sino que **el repo ya prometía ser
público**. Un repo privado marcado como plantilla es un botón que solo puede
pulsar su autor; todo el ritual de arranque del README está escrito para alguien
que no es él.

Dos datos de apoyo, por orden de peso:

- **Actions.** En privado con plan gratuito, el cómputo incluido son **$12/mes**
  (≈2.000 minutos Linux). En repos públicos los runners estándar son **gratis**,
  y aquí hay dos workflows que corren en cada push y en cada pull request. Pro
  sube el incluido a $18/mes, pero sigue siendo medido.
- **El precio de Pro ya no está publicado.** No aparece en `github.com/pricing`
  —que solo muestra Free, Team y Enterprise— ni en las páginas de planes de la
  documentación. La última cifra oficial es de abril de 2020: «GitHub Pro now has
  a reduced monthly price of $4». Se deja escrita como lo que es, un dato viejo,
  y no como el precio de hoy: quien quiera reabrir esto por el lado de pagar
  tiene que mirar su propia página de facturación.

### Lo que se comprobó antes de publicar, no después

Un repo público no se vuelve a hacer privado para lo que ya se indexó, así que
esto se miró antes. Sobre los 57 commits y los 60 ficheros que había en ese
momento:

- **Ningún secreto en el historial.** No hay `.env`, ni ficheros de credenciales,
  ni binarios con metadatos. Los dos únicos sitios donde podría vivir una clave
  nacen vacíos a propósito y siguen así: `WEB3FORMS_ACCESS_KEY` y
  `CLOUDFLARE_ANALYTICS_TOKEN`, los dos `undefined`. Las ~60 coincidencias de
  «secret» y «token» en el historial son **prosa** explicando los secretos del
  CI, no valores.
- **Los marcadores de posición son marcadores.** `https://ejemplo.com`,
  `hola@ejemplo.com`, `Nombre del sitio`, `Nombre Apellido Apellido`, NIF
  `00000000X`, worker `plantilla-sin-renombrar`. Dirección, teléfono, CP y
  coordenadas van **comentados**, que es la convención de `config.ts` justo para
  esto.
- **Lo único personal que sale es el correo del autor** en los metadatos de los
  commits, que ya es público en otros repos suyos. No es exposición nueva.

Eso es verdad del historial que se publicó. **No es una propiedad que el repo
mantenga solo**: nada en la puerta de calidad mira si un commit nuevo trae un
secreto.

## Decisión

**El repo es público y lleva licencia MIT en la raíz. `main` está protegido con
un ruleset que exige pull request y la puerta en verde.**

Las tres piezas son una, en este orden, porque el orden es parte de la decisión:
primero la licencia —de modo que no haya un instante público sin ella—, luego la
visibilidad, y la protección al final, que es lo que la visibilidad desbloquea.

**MIT y no otra.** Es la que ya llevan los repos públicos de su autor, es una
página, y es la que menos estorba a lo que esto es: código de arranque que se
copia y se modifica sin devolver nada. Apache-2.0 añade concesión de patentes y
cláusula de atribución en los cambios, que es peso para un escenario —adopción
por empresas con cartera de patentes— que una plantilla de webs de autónomo no
tiene. El dominio público (CC0, Unlicense) iría más lejos de lo necesario y
perdería la exención de garantía, que en algo que entrega **textos legales sin
revisión jurídica** es justo la cláusula que no conviene regalar.

## Consecuencias

### La disciplina de trabajar por PR deja de depender de la memoria

Es el punto de todo esto. Antes, nada impedía un `git push origin main`: solo no
hacerlo. Ahora GitHub lo rechaza, y el `pnpm check` de cada pull request pasa de
señal a requisito. Lo que eso significa al trabajar está en
[`AGENTS.md`](../../AGENTS.md#main-está-protegido-y-eso-no-se-deduce-leyendo-el-repo);
los detalles de la regla, en [`ci.md`](../contexto/ci.md).

### Las webs que nazcan de aquí **no** heredan esto, y es el gotcha

Esta es la consecuencia que más cuesta ver. Una web de cliente hecha con esta
plantilla será un repo **privado** —tiene datos de un negocio— y en plan gratuito
se va a comer el mismo 403. La plantilla puede entregar los workflows, la puerta
y la documentación; **no puede entregar la protección de rama**, porque eso no es
un fichero del repo sino un ajuste del lado de GitHub que depende del plan.

O sea: en la web del cliente, o se paga Pro, o la disciplina vuelve a ser
costumbre — con `main` publicando igual. Quien estrene la plantilla tiene que
decidirlo otra vez, y ahora sin la salida de hacerlo público.

### La licencia viaja con la copia, y hay que mirarla al estrenar

«Use this template» da un repo limpio sin historial, pero **sí se lleva los
ficheros**, `LICENSE` incluido. Una web de cliente con un MIT heredado por
descuido estaría ofreciendo al mundo el código de ese cliente. Por eso la
casilla está en [«Qué borrar»](../../README.md#qué-borrar-de-la-plantilla) y no
en una nota al pie.

### El CI sale gratis, y eso cambia qué se puede permitir

Con los runners estándar gratis en público, el coste de añadir un paso al
workflow deja de ser un presupuesto de minutos. No es una invitación a llenarlo,
pero quita el único argumento económico que había contra, por ejemplo, correr la
puerta también en una matriz de versiones de Node.

### Lo que se publicó, publicado está

No hay vuelta atrás útil. Volver el repo a privado no desindexa lo que se
clonó, se cacheó o se indexó mientras era público. Cualquier decisión futura
sobre este repo parte de que su historial es público.

### Lo que esto NO resuelve

- **Nadie vigila los secretos de los commits nuevos.** La verificación de arriba
  fue un corte en el tiempo. Si algún día entra una clave, entra a un repo
  público — y el remedio ya no es un `git rebase`, es revocar la clave.
- **El ruleset no es revisión.** Exige que haya PR y que el check esté verde; no
  exige que alguien la lea. En un repo de un autor eso es lo correcto —exigirse
  aprobación a sí mismo se resuelve con un clic y solo añade ruido—, pero
  conviene no confundir «protegido» con «revisado».
- **La licencia no es asesoramiento jurídico**, igual que los textos legales de
  la plantilla. MIT está elegida por su encaje práctico, no por un dictamen.

## Cuándo deja de valer

- **Cuando este repo tenga que guardar algo que no puede ser público.** Y
  entonces la respuesta correcta casi nunca es volverlo privado —eso no
  desindexa nada— sino que **ese algo no vive aquí**: un repo nuevo y privado.
  Si se vuelve privado de verdad, hay que saber que las reglas de `main` se
  caen con la visibilidad y vuelve el 403.
- **Cuando la plantilla deje de ser algo que se copia.** Si un día se publica
  como paquete o como `create-*`, la licencia se revisa a la luz de lo que
  signifique entonces redistribuirla — y de las licencias de lo que arrastre.
- **Cuando GitHub cambie el trato.** Las reglas sobre `main` son gratis en
  público porque GitHub lo regala hoy. Es el pie en el que se apoya la mitad de
  esta decisión y no es nuestro.
- **Y no deja de valer por esto:** porque alguien quiera trabajar sin pasar por
  una pull request. Eso es exactamente lo que la decisión impide a propósito.

## Verificación

Hecha el 2026-12-04, no pendiente. Las dos llamadas que daban 403 responden:

```sh
gh api repos/agualis/portfolio-template/rules/branches/main   # las cuatro reglas
gh repo view --json visibility,licenseInfo,isTemplate         # PUBLIC, MIT, true
```

Y la mitad que de verdad importa —que la regla frena— se comprobó intentándolo,
empujando a `main` un commit suelto construido con `commit-tree` para no tocar
ninguna rama:

```
remote: error: GH013: Repository rule violations found for refs/heads/main.
remote: - Changes must be made through a pull request.
remote: - Required status check "puerta" is expected.
 ! [remote rejected] a618246 -> main (push declined due to repository rule violations)
```

Valía la pena correrlo, y no por formalidad: **la primera versión de la regla no
frenaba**. Se creó con el rol de admin como actor exento —que es lo que parece
razonable— y en un repo con un solo administrador eso la deja en un cartel,
`current_user_can_bypass: "always"`. Una regla mal configurada se parece mucho a
una que funciona: las dos se ven verdes en la pantalla de ajustes, y la única
diferencia visible está en un campo de la API que nadie mira. Se corrigió a
`bypass_actors: []` antes de dar esto por hecho.

Lo que queda sin comprobar, a sabiendas: que el check exigido siga llamándose
como el job. Eso no se puede verificar de una vez —se rompe el día que alguien
renombre el job— y por eso está escrito como gotcha en
[`ci.md`](../contexto/ci.md) en vez de como comprobación aquí.

## Adenda (2026-12-04) — La verificación no miró las rutas (#50)

**Lo que se escapó.** La revisión de «qué se publica» buscó secretos y
marcadores, y no buscó **rutas**. Se publicaron cuatro ficheros con la ruta
absoluta de la copia local de `pasito-web` en el disco del autor
(`/Users/<usuario>/pasito/web`): `.claude/settings.json` —en `deny` y en
`additionalDirectories`—, `AGENTS.md`, `CLAUDE.md` y el valor por defecto de
`scripts/hooks/guard-referencia.sh`. `settings.json` traía además un permiso
`gh api` con el nombre de este repo escrito literal.

Lo que pesaba no era el nombre de usuario, sino la herencia: una web nacida con
«Use this template» recibía una configuración de agente que concedía acceso a un
directorio que en su máquina no existe, nombraba el proyecto de un cliente ajeno
y daba permiso sobre un repo que no es el suyo. Una configuración que miente
sobre su entorno es peor que no tenerla, porque no falla: se queda ahí.

**Lo que se hizo.**

- **`.claude/settings.json` sigue versionado**, pero solo con lo que es de la
  plantilla: los permisos de `pnpm`, `git` y `gh`, el hook y los worktrees. Lo
  que es de una máquina —la ruta de la referencia, sus permisos, sus directorios
  adicionales— va en `.claude/settings.local.json`, que no se commitea. Sacarlo
  entero habría obligado a cada web a reescribir un arranque que sí le sirve.
- **El permiso de `gh api` usa `{owner}/{repo}`**, que `gh` rellena con el repo
  del directorio actual: el mismo texto es verdad aquí y en cada web derivada.
- **La ruta tiene un nombre y no un valor**: `PORTFOLIO_REF_PATH`. Lo leen el
  hook y los documentos, y cada máquina le da valor en su `settings.local.json`.
  Sin valor, el hook no tiene qué proteger y deja pasar todo, que es lo correcto
  en un clon sin `pasito-web` al lado.
- **Y la comprobación que faltó ya no es un corte en el tiempo**:
  `scripts/rutas-de-maquina.test.mjs` corre en `pnpm check` y falla si un
  fichero versionado contiene `/Users/<nombre>/` o `/home/<nombre>/`. Los
  secretos siguen sin vigilancia, como dice «Lo que esto NO resuelve».

**El historial no se reescribe.** La ruta sigue en los commits anteriores al
#50, y se queda ahí a sabiendas:

- **Lo que hay dentro es un nombre de usuario, no una credencial.** No abre
  nada, y el correo del autor —que es más identificable— ya va en cada commit.
- **No deshace nada.** El repo ya era público e indexable: un `git filter-repo`
  quita la ruta del historial nuevo, no de los clones, cachés ni forks que ya la
  tengan. Es el mismo argumento de [«Lo que se publicó, publicado
  está»](#lo-que-se-publicó-publicado-está).
- **Y cuesta caro.** Reescribe todos los SHA desde el primer commit, rompe los
  enlaces a commits de los issues y las PRs ya fusionadas, y exige un push
  forzado a `main` que el ruleset impide —habría que desactivar la regla
  justo para esto—.

No se reabre por verla en un `git log -p`. Se reabre si algún día lo que hay en
el historial es **una credencial**, y entonces el remedio tampoco es reescribir:
es revocarla.

**Para la próxima vez que un repo de esta familia se haga público**, a la lista
de [«Lo que se comprobó antes de publicar»](#lo-que-se-comprobó-antes-de-publicar-no-después)
le falta esta línea. Se deja aquí y no allí, porque esa lista es el registro de
lo que se miró aquel día; la búsqueda va sobre los ficheros y sobre el
historial:

```sh
git grep -nIE '/(Users|home)/[A-Za-z0-9._-]+/'               # ficheros de hoy
git log -p --all | grep -nE '/(Users|home)/[A-Za-z0-9._-]+/' # el historial
```
