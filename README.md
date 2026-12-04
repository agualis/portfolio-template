# portfolio-template

Plantilla de arranque para webs estáticas de escaparate (portfolios, webs de
autónomo, folletos informativos sin CMS ni backend): **Astro 7 estático** +
**Cloudflare Workers static assets**, con una puerta de calidad determinista y
la capa legal y de contacto que necesita cualquier web de autónomo español.

Se usa con el botón **«Use this template»** de GitHub —que da un repo limpio,
sin heredar este historial— y después se sigue el ritual de abajo.

## Lo que esta plantilla NO hace

Esto va antes que la lista de virtudes a propósito: es más barato decepcionar
aquí que en la tercera hora de uso.

- **No trae modelo de contenido.** No hay colecciones, ni esquemas, ni un blog.
  Trae una portada y las páginas legales; el resto de la estructura la define
  cada web. Si necesitas fichas, catálogo o entradas, eso es trabajo tuyo desde
  cero —con la ventaja de que la puerta de calidad ya las vigilará.
- **No trae CMS, y eso decide quién puede editar la web.** El contenido vive en
  el repo y se publica con un commit, así que el modelo de edición es **«el
  cliente escribe, el desarrollador aplica»**. No se ve en ninguna pantalla y es
  lo que hace esta plantilla inservible para algunos encargos: si tu
  cliente quiere publicar él, o el contenido cambia cada semana, esto no es lo
  que necesita. Los cuatro casos en que esta plantilla es la herramienta
  equivocada están en
  [ADR-0005](docs/adr/0005-sin-cms-el-contenido-vive-en-git.md), y conviene
  leerlos **antes** de aceptar el trabajo.
- **No trae diseño ni paleta.** Solo un layout mínimo y legible, sin
  tipografías propias, sin componentes de UI y sin sistema de tokens. Una web
  recién estrenada se ve sobria y sosa, y eso es lo esperado.
- **No trae el juego completo de iconos.** Trae uno de relleno
  (`public/favicon.svg`) y una etiqueta, y ahí se acaba: ni `favicon.ico`, ni el
  `apple-touch-icon` que iOS usa en la pantalla de inicio, ni
  `manifest.webmanifest`. Los dos primeros son un fichero y una línea cuando
  hagan falta; el último no se contempla. Y el que trae **hay que
  sustituirlo**: la puerta de publicación no lo deja pasar
  ([El icono del sitio](#el-icono-del-sitio)).
- **Los textos legales no son asesoramiento jurídico.** Van sin revisión de
  nadie que sepa de derecho. El detalle, y los casos en que directamente no
  bastan, en [la sección de más abajo](#la-capa-legal-es-un-punto-de-partida-no-asesoramiento).
- **No es un `create-*` ni un paquete publicado.** No hay instalador ni
  actualizaciones: lo que te llevas es una copia, y a partir del primer commit
  es tu repo. Las mejoras que se hagan aquí después **no bajan** a tu web.
- **El arranque es manual, y es una decisión.** No hay un `scripts/init.mjs`
  que pregunte y sustituya; hay una checklist que lee un humano, así que
  estrenar la plantilla cuesta una sesión de trabajo y no un comando. El porqué
  —y el disparador que haría escribir el script— está en
  [ADR-0003](docs/adr/0003-el-arranque-es-una-checklist-y-no-un-script.md).

## Qué sí trae

- Astro 7 estático sobre pnpm ([ADR-0006](docs/adr/0006-astro-7-como-version-de-partida.md)),
  con `trailingSlash` y `canonical` coherentes de punta a punta
  ([ADR-0001](docs/adr/0001-una-forma-canonica-por-url.md)).
- Dos puertas de calidad deterministas —**`pnpm check`** antes de cada commit y
  `pnpm check:release` antes de publicar— que atrapan los fallos de una web
  estática que no rompen nada y solo se ven en producción. Qué exige cada una
  se mantiene en un solo sitio, y no es este: la tabla está en
  [`AGENTS.md`](AGENTS.md#la-puerta-de-calidad) y el porqué en
  [ADR-0002](docs/adr/0002-puerta-estatica-sobre-oxc.md).
- Despliegue en Cloudflare con un push a `main`, con la puerta delante
  ([ADR-0004](docs/adr/0004-hosting-cloudflare-workers-static-assets.md), que
  incluye lo que **no** hay que tocar al mover un dominio con correo).
- Las dependencias se actualizan solas y **agrupadas**, para que una tanda sea
  una pull request o dos y no once, con la puerta delante de cada una
  ([`.github/dependabot.yml`](.github/dependabot.yml)). Los *majors* llegan
  sueltos, que es como hay que leerlos. Hay un ajuste de GitHub que sí tienes
  que encender tú: [los avisos de
  seguridad](#las-dependencias-se-actualizan-solas-los-avisos-de-seguridad-no).
- `src/config.ts` como fuente única de verdad: navegación, pie, legales,
  JSON-LD y formulario salen de ahí.
- Aviso legal, privacidad, cookies, formulario de contacto **sin backend**
  ([ADR-0009](docs/adr/0009-el-formulario-lo-entrega-un-servicio-externo.md)) y
  consentimiento RGPD. Sin cookies y por tanto **sin banner**
  ([ADR-0010](docs/adr/0010-sin-cookies-y-por-tanto-sin-banner.md)).
- Analítica **sin cookies** lista para enchufar con un token, y los párrafos
  legales que hoy dicen que esta web no mide audiencia cambian con él
  ([ADR-0011](docs/adr/0011-la-analitica-sin-cookies-se-declara-en-el-repo.md)).
- SEO base: sitemap, `robots.txt`, `canonical`, Open Graph y JSON-LD.
- La capa de orientación para agentes de IA ([`AGENTS.md`](AGENTS.md),
  [`CONTEXT.md`](CONTEXT.md) + [`docs/contexto/`](docs/contexto/),
  [`docs/adr/`](docs/adr/)).

---

## El ritual de arranque

Esta tabla es el índice del resto del README: cada paso enlaza a la sección que
lo cuenta, y se hacen de arriba abajo. **El final va en ese orden y no en otro**
—la puerta en verde es requisito del despliegue— y lo de la última fila **no
existe hasta que la web está publicada**.

<!-- No escribas aquí cuántos pasos son, ni cuántas comprobaciones hay al final,
     ni remitas a un paso por su número: la tabla gana filas y la cifra caduca
     sola, y entonces hay que corregirla desde un ticket que no iba de esto —ya
     pasó dos veces seguidas—. Las remisiones citan la sección y van enlazadas,
     que es lo que lleva al sitio. El porqué, en el ADR-0003. -->

| # | Paso | Dónde está contado |
|---|---|---|
| 1 | Poner el repo en marcha y ver la puerta en verde **antes de tocar nada** | [Antes de empezar](#antes-de-empezar) |
| 2 | Rellenar `src/config.ts` | [Lo primero y casi lo único](#lo-primero-y-casi-lo-único-srcconfigts) |
| 3 | Renombrar el proyecto en `package.json` y `wrangler.jsonc` | [Renombrar el proyecto](#renombrar-el-proyecto) |
| 4 | Decidir las dos cosas de SEO que no tienen buen valor por defecto | [El SEO](#el-seo-dos-decisiones-y-una-comprobación) |
| 5 | Sustituir el icono de relleno que la plantilla trae puesto | [El icono del sitio](#el-icono-del-sitio) |
| 6 | Leer los tres legales y comprobar que dicen la verdad de tu actividad | [La capa legal](#la-capa-legal-es-un-punto-de-partida-no-asesoramiento) |
| 7 | Dar de alta Web3Forms y pegar la clave | [El formulario de contacto](#el-formulario-de-contacto) |
| 8 | Enchufar la analítica sin cookies, si quieres saber cuántas visitas tienes | [La analítica sin cookies](#la-analítica-sin-cookies) |
| 9 | Escribir la portada y las páginas que la web necesite | [Escribir las páginas](#escribir-las-páginas) |
| 10 | Borrar lo que la plantilla trae de andamio, y escribir el vocabulario que solo tú puedes escribir | [Qué borrar de la plantilla](#qué-borrar-de-la-plantilla) |
| 11 | `pnpm check` en verde | [Antes de empezar](#antes-de-empezar) |
| 12 | Dar de alta los dos secretos del CI, encender los avisos de Dependabot y publicar | [Publicar](#publicar-los-dos-secretos-del-ci) |
| 13 | Las comprobaciones que solo existen con la web en pie | [Con la web publicada](#lo-que-solo-se-comprueba-con-la-web-publicada) |

**Se pueden saltar dos, y son los dos únicos.** El de
[Web3Forms](#el-formulario-de-contacto), si la web no va a llevar formulario:
sin clave, `/contacto/` enseña el correo y dice que el formulario está sin
configurar. Y el de [la analítica](#la-analítica-sin-cookies), si no necesitas
el dato: sin token, la web no mide nada y sus legales dicen que no mide. Los dos
son estados válidos y no errores a medio arreglar: es la diferencia entre un
opcional que falta y un opcional mal puesto.

---

## Antes de empezar

Lo primero es tener el repo delante. **«Use this template» crea tu repo en
GitHub, pero no te lo baja**: hay que clonar el que te acaba de crear —el tuyo,
no este.

```sh
git clone git@github.com:tu-usuario/tu-repo.git
cd tu-repo
```

Y lo que hace falta tener instalado:

- **Node 24** — el *major* está fijado en [`.nvmrc`](.nvmrc), así que con `nvm`
  basta `nvm use`. El suelo que acepta el repo es Node 22.23.4 (`engines` de
  [`package.json`](package.json)).
- **pnpm**, que lo fija `packageManager`. Con Corepack activado
  (`corepack enable`) no hay que instalarlo a mano.
- Una **cuenta de Cloudflare**, para
  [publicar](#publicar-los-dos-secretos-del-ci) —y para
  [la analítica](#la-analítica-sin-cookies), si la quieres—. No hace falta hasta
  entonces.
- Opcional, pero recomendable: una cuenta en
  [web3forms.com](https://web3forms.com) para el formulario.

```sh
pnpm install
pnpm check
```

**Ese primer `pnpm check` tiene que salir en verde con la plantilla sin tocar**,
y es la razón de correrlo antes de editar nada: si falla aquí, el problema es
tu entorno —versión de Node, instalación a medias— y no tu trabajo. Averiguarlo
ahora cuesta un minuto; averiguarlo después de tres horas de cambios cuesta la
tarde.

`pnpm check` es el único comando que hay que recordar: va antes de cada commit
y es lo que corre en cada pull request. Lo que encadena y lo que exige está en
[`AGENTS.md`](AGENTS.md#la-puerta-de-calidad), que es donde se mantiene.

```sh
pnpm dev       # servidor local en http://localhost:4321
pnpm format    # si la puerta se queja del formato, no lo arregles a mano
```

## Lo primero y casi lo único: `src/config.ts`

[`src/config.ts`](src/config.ts) es la fuente única de verdad del sitio: de ahí
salen la navegación, el pie, los `canonical`, el JSON-LD, los tres textos
legales y el destinatario del formulario. **El 90 % de la personalización de una
web vive en este fichero**, y es el que conviene leer entero —está comentado
campo a campo— antes de escribir nada.

Lo que hay que rellenar sí o sí:

| Constante | Qué es |
|---|---|
| `SITE_URL` | el dominio canónico, sin `www` y sin barra final. Dejarlo en `https://ejemplo.com` se nota en producción: de aquí salen el sitemap y los `canonical` |
| `SITE` | nombre, nombre corto y la frase que sale en Google |
| `CONTACTO.email` | el buzón. Es el único campo de contacto obligatorio |
| `TITULAR` | nombre fiscal y NIF, que es lo que exige la LSSI y lo que rellena el aviso legal |
| `NAV` | la navegación. Declarar una ruta aquí es lo que hace que la puerta exija que esa página exista |

Y una regla que conviene entender antes de pelearse con el fichero: **todos los
valores que vienen escritos son marcadores de posición, y lo que no aplique se
borra**. Los campos opcionales están pensados para faltar —dirección, teléfono,
coordenadas, horario, redes— y las plantillas aguantan su ausencia sin imprimir
huecos vacíos. Un centro con local a la calle publica su dirección; una
ilustradora que trabaja desde casa no quiere publicar la suya, y la plantilla no
debe empujarla a ello. Por eso varios opcionales vienen **comentados** y no
vacíos: un marcador que se olvida de borrar acaba publicado, y uno comentado
simplemente no existe.

El porqué de la forma del fichero, y qué deliberadamente no trae el layout, en
[`docs/contexto/config-y-layout.md`](docs/contexto/config-y-layout.md).

## Renombrar el proyecto

Dos ficheros, y el segundo importa más de lo que parece:

1. **[`package.json`](package.json)** → `name` y `description`. Es cosmético:
   el paquete es privado y no se publica.
2. **[`wrangler.jsonc`](wrangler.jsonc)** → `name`, que viene como
   `plantilla-sin-renombrar`. **Esto no es cosmético.** Es el nombre del Worker,
   o sea el del proyecto en Cloudflare, y es lo que no se puede cambiar después
   sin crear otro proyecto. El valor está escrito para que moleste: sin
   renombrar, el sitio se publica en
   `plantilla-sin-renombrar.<subdominio>.workers.dev` y se lee en la primera
   línea de la salida del despliegue.

## El SEO: dos decisiones y una comprobación

El sitemap, el `robots.txt` y los `canonical` salen solos de `SITE_URL`: no hay
nada que hacer con ellos más que rellenar el dominio. Lo que **no** se puede
dejar por defecto son dos cosas de [`src/config.ts`](src/config.ts) y
[`src/imagen-og.ts`](src/imagen-og.ts):

1. **`TIPO_ENTIDAD`** — qué es este sitio para Google: `Person` (alguien que se
   ofrece a sí mismo), `ProfessionalService` (un servicio con nombre propio, con
   local o sin él) o `LocalBusiness` (un negocio al que la gente va). Viene en
   `ProfessionalService`, que es el que menos supone. Elegir `LocalBusiness` por
   inercia —es lo que usan casi todos los ejemplos que se encuentran— hace que
   Google espere dirección postal y horario de un autónomo que trabaja desde
   casa.
2. **La imagen de compartir.** La plantilla trae el cableado y no la imagen,
   a propósito: sin ella la tarjeta sale con título y descripción, que se ve
   bien, y una de relleno que nadie sustituye se publica justo donde más se ve.
   Para ponerla: crea `src/assets/` —en `src/` y no en `public/`, que es lo que
   mete la imagen en el pipeline de Astro— deja ahí el fichero, y cambia las dos
   líneas del final de [`src/imagen-og.ts`](src/imagen-og.ts): se descomenta el
   `import` **y** se sustituye el `undefined` de `IMAGEN_OG` por el nombre
   importado, dejando la anotación de tipo. Las dos, no solo la primera: con el
   import descomentado y la constante en `undefined` no hay imagen y sí un
   import sin usar. El fichero lo explica en su cabecera, medidas incluidas.

Si hay local a la calle, además: `CONTACTO.direccion`, `cp`, `coords`,
`mapsUrl` y `HORARIO`. Todos opcionales, y lo que falte simplemente no se
publica — un JSON-LD con campos vacíos es peor que no tenerlo.

La comprobación que da título a esta sección no se puede hacer todavía:
necesita la web en pie y está entre
[las que solo se comprueban publicando](#lo-que-solo-se-comprueba-con-la-web-publicada).

## El icono del sitio

La plantilla trae **un icono de relleno** en
[`public/favicon.svg`](public/favicon.svg): un cuadrado con un aro, en el mismo
gris del resto. Es el único marcador de posición que se entrega **puesto** —los
de `config.ts` van comentados y la imagen de compartir no se entrega—, y por eso
tiene paso propio en el ritual: si nadie lo toca, se publica.

Para ponerle el tuyo: deja tu SVG en `public/favicon.svg`, **con ese nombre**.
No hay nada más que tocar; la etiqueta ya está emitida en
[`BaseLayout.astro`](src/layouts/BaseLayout.astro) y apunta a esa ruta fija.

Y la puerta no te deja olvidarlo. El fichero de la plantilla lleva dentro un
comentario que empieza por `ICONO SIN SUSTITUIR`, y mientras ese texto siga ahí:

| Comando | Qué pasa |
|---|---|
| `pnpm check` | sale **en verde** y lo cuenta como pendiente |
| `pnpm check:release` — o sea, el despliegue | **falla**, y no se publica nada |

Sustituir el fichero se lleva la marca por delante, que es el caso corriente. Si
en vez de sustituirlo lo editas —cambiarle el color para probar—, borra tú ese
comentario: es lo que la puerta lee, no el dibujo.

**Si tu web no va a llevar icono**, borra el fichero **y** la línea
`<link rel="icon" …>` del layout. Las dos: con una sola de las dos, `pnpm check`
falla en todas las páginas por enlace a una ruta que no existe. Es deliberado —
un `<link>` que apunta al vacío es peor que no tener la etiqueta.

### Una etiqueta, y lo que se queda fuera

La plantilla emite **una sola** etiqueta, el `favicon.svg`. Con eso pintan el
icono Chrome, Firefox y Edge. Lo que **no** está comprobado aquí es Safari: su
soporte del SVG en `rel="icon"` ha ido cambiando de versión en versión y no se
ha medido contra un Safari real, así que si tu público es de Mac y de iPhone,
dalo por un hueco y tápalo. Cada uno es un fichero en `public/` y, como mucho,
una línea en el layout:

- **`favicon.ico`**, de 32×32, para quien pida `/favicon.ico` de oficio —
  navegadores viejos, lectores de RSS, algún bot—. Ahora mismo esa ruta
  devuelve 404, medido contra el runtime de Cloudflare. Es el único de los tres
  que **no** necesita etiqueta: se pide solo.
- **`apple-touch-icon.png`**, de 180×180, que es lo que iOS usa en la pantalla
  de inicio; sin él pone una captura de la página. Lleva su línea:
  `<link rel="apple-touch-icon" href="/apple-touch-icon.png" />`.

Ninguno de los dos lo trae la plantilla, y la razón es la misma por la que el
que sí trae lleva freno: un icono de relleno que nadie sustituye se publica, y
dos ficheros más son dos marcadores más que vigilar. Prefiere un hueco escrito
a un relleno olvidado.

Y lo que no trae **ni con huecos** es un `manifest.webmanifest`: es la puerta a
una web instalable como app —nombre, colores, iconos de todos los tamaños,
pantalla de arranque— y una web de escaparate no es eso.

## La capa legal es un punto de partida, no asesoramiento

La plantilla trae las tres páginas que toda web de autónomo español necesita
—[aviso legal](src/pages/aviso-legal.astro),
[privacidad](src/pages/privacidad.astro) y
[cookies](src/pages/cookies.astro)— rellenadas desde `TITULAR` y `CONTACTO` de
[`src/config.ts`](src/config.ts). Rellenas el config una vez y los tres textos
quedan coherentes entre sí, que es justo donde se equivoca todo el mundo al
copiar textos de otra web: el NIF se actualiza en uno de los tres y los otros
dos siguen mintiendo durante años.

Dicho eso, y no es una fórmula de cortesía:

> **Estos textos son un punto de partida técnico, no asesoramiento legal.** Van
> sin revisión jurídica. La plantilla aporta la estructura y el cableado, no la
> validez: que digan la verdad sobre la actividad real y sobre el tratamiento
> real de datos es responsabilidad de quien publica la web. Si el sitio trata
> datos de salud, cobra en línea, manda una newsletter o cede datos a terceros,
> estos textos **no bastan** y conviene que los revise alguien que sepa.

Así que lo que el ritual pide aquí es **leerse los tres de arriba abajo** con el
config ya rellenado, en `pnpm dev`, comprobando frase por frase que lo que
dicen es verdad de tu actividad. No es una revisión de formato: es lo único que
convierte tres plantillas en tres textos tuyos.

### El camino por defecto es sin cookies

La plantilla nace con **analítica sin cookies → sin banner de consentimiento**,
y la política de cookies es un texto corto que explica exactamente eso.

El momento de decidirlo es **antes** de enchufar Google Analytics, no después de
que alguien pida un banner. Si una web mete analítica con cookies, lo que entra
con ella es trabajo nuevo y no un ajuste: reescribir la página de cookies,
implementar el banner **y el bloqueo previo al consentimiento**, y permitir
retirarlo con la misma facilidad. Es un ticket, y si se reabre la decisión, se
reabre con un ADR. El detalle está en
[`docs/contexto/legales.md`](docs/contexto/legales.md).

Lo que **sí** cabe sin reabrir nada es saber cuántas visitas tienes: eso se
resuelve con analítica que no escribe en el dispositivo, y viene lista para
enchufar en [su propio paso del ritual](#la-analítica-sin-cookies). Si la
enchufas, los dos párrafos que hoy dicen que esta web no mide audiencia
**cambian solos** — por eso es un token en el config y no un `<script>` que
pegar a mano.

## El formulario de contacto

`/contacto/` trae un formulario **sin backend**: el navegador hace POST a
[Web3Forms](https://web3forms.com) y la ficha llega a tu correo. Nunca hay un
servidor propio que mantener, vigilar y pagar — y eso es una decisión, no una
carencia: el porqué está en
[`docs/contexto/formulario.md`](docs/contexto/formulario.md).

**De serie el formulario no se pinta.** Hasta que no haya clave, `/contacto/`
muestra los datos de contacto y dice que está sin configurar, en vez de un
formulario que aceptaría el envío y fallaría en cada intento.

### Darlo de alta

1. Crea una cuenta en [web3forms.com](https://web3forms.com) con el correo donde
   quieras recibir las fichas —el mismo de `CONTACTO.email`, normalmente.
2. **Verifica ese correo.** La clave solo entrega en la cuenta con la que se dio
   de alta, así que sin verificar no llega nada.
3. Copia la *access key* y pégala en `WEB3FORMS_ACCESS_KEY`, en
   [`src/config.ts`](src/config.ts), sustituyendo `undefined` y **dejando la
   anotación de tipo** — el porqué, en el comentario de esa constante.
4. Lee la política de privacidad de Web3Forms y comprueba que te sirve: es el
   **encargado del tratamiento** de lo que te escriban, y la página de
   privacidad lo nombra como tal. Mira en particular cuánto guarda los envíos y
   **dónde** (si hay transferencia internacional de datos, te afecta a ti, no a
   la plantilla).

> **Esa clave es pública por diseño y no es un secreto filtrado.** Viaja en el
> HTML que sirve el navegador, porque tiene que estar ahí para que el formulario
> funcione. Lo que la protege es que **solo puede entregar en tu cuenta**. No la
> muevas a un secreto de CI: ahí no sirve de nada —el build la inlinearía igual—
> y encima hay un secreto más que mantener. Si alguna vez molesta, se **revoca**
> en el panel de Web3Forms.

Que la clave esté puesta no quiere decir que las fichas lleguen. Eso se
comprueba enviando de verdad, y para eso hace falta la web publicada: está entre
[las que solo se comprueban publicando](#lo-que-solo-se-comprueba-con-la-web-publicada).

## La analítica sin cookies

Un paso opcional del ritual, y el que responde la pregunta que llega la primera
semana: **¿cuánta gente entra en la web?** Se contesta sin banner de
consentimiento, porque la analítica que trae cableada la plantilla no escribe
nada en el dispositivo de quien visita
([ADR-0011](docs/adr/0011-la-analitica-sin-cookies-se-declara-en-el-repo.md)).

**De serie no mide nada.** Sin token, el HTML servido es el de una web sin
analítica —ni un byte de más— y los legales dicen que no se mide audiencia. Si
la web no necesita el dato, este paso se salta y no queda nada a medias.

### Enchufarla

1. Entra en el panel de Cloudflare, en **Web Analytics**, y añade el dominio de
   la web.
2. **Elige la instalación manual: «Enable with JS Snippet installation».** Este
   paso es el que se hace mal, porque la opción que viene marcada es otra —la
   inyección automática— y además funciona, así que nada parece ir mal. Lo que
   va mal se explica abajo.
3. Copia el *site token* y pégalo en `CLOUDFLARE_ANALYTICS_TOKEN`, en
   [`src/config.ts`](src/config.ts), sustituyendo `undefined` y **dejando la
   anotación de tipo** — el porqué, en el comentario de esa constante.
4. **Vuelve a leer la política de cookies y el apartado 7 de privacidad.** Con
   el token puesto los dos textos han cambiado: ahora describen la medición en
   vez de negarla, nombran a Cloudflare y explican por qué no se te pide
   consentimiento. Son los mismos textos que firmas tú, así que léelos como
   leíste los tres de
   [la capa legal](#la-capa-legal-es-un-punto-de-partida-no-asesoramiento).

> **Por qué la instalación manual y no la automática.** La automática mide igual
> —Cloudflare mete el fragmento al servir la página— pero entonces la medición
> vive **solo en el panel**: el repo no sabe que esta web mide, así que los dos
> párrafos legales siguen diciendo que no mide, y **nada lo puede detectar**. El
> fragmento no está en `dist/`, aparece al servir, así que no hay puerta de
> calidad que pueda avisarte. Un legal falso publicado que nadie va a notar es
> exactamente el fallo que esta plantilla intenta no cometer. Y si dejas las dos
> instalaciones activadas, cada visita se cuenta dos veces.

Lo que ganas a cambio de ese clic bien dado: el token está en el repo, a la
vista, y la prosa legal cuelga de él. **O mides y los legales lo dicen, o no
mides y lo dicen también.** No hay un tercer estado.

### Lo que esta analítica no te va a dar

Conviene saberlo antes de prometérselo a nadie: no hay embudos, ni usuarios
recurrentes identificados, ni atribución de campañas. Todo eso necesita estado
en el navegador, y con ello vuelve el banner y el trabajo que arrastra
([ADR-0010](docs/adr/0010-sin-cookies-y-por-tanto-sin-banner.md)). Lo que da son
las visitas por página, de dónde vienen y cómo de rápido carga — que para una
web de escaparate es lo que alguien va a mirar de verdad.

Que el token esté puesto no quiere decir que el panel reciba datos. Eso se
comprueba con la web publicada: está entre
[las que solo se comprueban publicando](#lo-que-solo-se-comprueba-con-la-web-publicada).

## Escribir las páginas

La plantilla sirve seis rutas: la portada, `/contacto/`, los tres legales y un
404. La portada ([`src/pages/index.astro`](src/pages/index.astro)) **no es
contenido**: es la prueba de que el layout funciona y el sitio por el que se
empieza a escribir. Su texto se sustituye entero; lo que conviene conservar es
la forma —título por prop, ningún dato del sitio escrito a mano en la página.

Para añadir una página: créala en `src/pages/` y **declárala en `NAV` o en
`RUTAS_EXTRA`** de `config.ts`. No hay ninguna otra lista de rutas que
mantener; la puerta lee esas dos. Y puedes declarar la navegación **antes** de
escribir las páginas: la asimetría entre las dos puertas está pensada
justamente para eso, y la cuenta exacta está en la tabla de
[`AGENTS.md`](AGENTS.md#la-puerta-de-calidad).

Y una advertencia que importa más aquí que en otros sitios: **nada de la puerta
de calidad revisa el marcado de tus `.astro`**. Ni a11y, ni `<img>` sin `alt`,
ni botones sin nombre accesible — la misma tabla tiene las filas de «nadie».
Eso lo miras tú.

## Qué borrar de la plantilla

Esto es andamio de la plantilla, no de tu web. Si sobrevive al primer commit,
sobrevive para siempre.

- [ ] **La sección `ANDAMIO TEMPORAL` de [`AGENTS.md`](AGENTS.md), entera.**
      Es la más importante de esta lista: es el mapa de ficheros del proyecto
      del que se extrajo todo esto, con las instrucciones para protegerlo
      mientras se extrae, y a tu web no le sirve de nada. Con ella se van
      `scripts/hooks/guard-referencia.sh`, su prueba y su enganche en el bloque
      `hooks` de `.claude/settings.json`. Y se van también los dos avisos del
      final de la sección —el de que el proyecto de referencia va en Astro 5 y
      el de que no tiene oxlint—, que solo tienen sentido mientras se extrae.

      Lo que **no** encontrarás es la ruta de ese proyecto en el disco de nadie:
      nunca va en un fichero versionado, y `pnpm check` falla si alguna entra
      ([ADR-0012](docs/adr/0012-repo-publico-con-licencia-mit.md#adenda-2026-12-04--la-verificación-no-miró-las-rutas-50)).
      El `.claude/settings.json` que heredas es todo de la plantilla —permisos
      de `pnpm`, `git` y `gh` sobre tu propio repo, y los worktrees— y lo que sea
      de tu máquina va en `.claude/settings.local.json`, que no se commitea.
- [ ] **El resto de `AGENTS.md` y de `CLAUDE.md`, releídos como si fueran
      tuyos.** Lo que habla de la puerta de calidad y de las convenciones te
      vale tal cual; lo que dice «esto es una plantilla en construcción» y
      remite a los issues de *este* repo, no. En `CLAUDE.md`, la sección del
      proyecto de referencia se va con el andamio.
- [ ] **Las referencias a issues en los comentarios del código** (`(#3)`,
      `(#9)`, `#10`…). Son del tracker de esta plantilla: en tu repo apuntan a
      números que no existen o, peor, a issues tuyos sin ninguna relación. Son
      dieciséis, repartidas por `src/config.ts`, `src/imagen-og.ts`,
      `src/styles/global.css`, `src/pages/index.astro`, `astro.config.mjs` y
      `wrangler.jsonc`:

      ```sh
      grep -rnE '#[0-9]{1,2}\b' src astro.config.mjs wrangler.jsonc   # 15, en el código
      grep -rnE '#[0-9]{1,2}\b' CONTEXT.md AGENTS.md docs             # unas 85, en la documentación
      ```

      El `{1,2}` es lo que deja fuera los colores hex de `global.css`, que si
      no salen todos. El comentario se queda; lo que se borra es el número.
      Ojo con `docs/adr/`: **no queda exento**. Los enlaces entre ADR
      (`ADR-0004`, y los `[#3]`, `[#5]` o `#25` que algunos citan) son dos cosas
      distintas — el nombre de un ADR apunta a un fichero que viaja contigo y se
      queda; el número de issue apunta al tracker de esta plantilla y se va.
- [ ] **Este README.** El tuyo es otro documento: qué es la web, cómo se corre
      en local y cómo se publica. De aquí conviene llevarse, eso sí, el aviso de
      que los legales no son asesoramiento jurídico y los dos `curl` de
      verificación, que se repiten cada vez que cambia el dominio.
- [ ] **El texto de la portada**, que dice literalmente «plantilla recién
      estrenada».
- [ ] **Los marcadores de posición de `src/config.ts`**: `https://ejemplo.com`,
      `hola@ejemplo.com`, `Nombre del sitio`, `Nombre Apellido Apellido`,
      `00000000X`. Si la web se publica con alguno puesto, se ve en el pie y en
      los legales:

      ```sh
      grep -rnE 'ejemplo\.com|00000000X|Nombre del sitio|Nombre Apellido' src
      ```

      Los cinco están en `config.ts`; el sexto resultado es un comentario de
      `robots.txt.ts` que habla del dominio y no hay que tocar.
- [ ] **`plantilla-sin-renombrar`** en `wrangler.jsonc`, si no lo hiciste ya al
      [renombrar el proyecto](#renombrar-el-proyecto).
- [ ] **El `LICENSE`, que se *sustituye* y no se borra.** Es la licencia *de la
      plantilla* —MIT, porque la plantilla se copia a propósito
      ([ADR-0012](docs/adr/0012-repo-publico-con-licencia-mit.md))— y «Use this
      template» se la lleva con los demás ficheros aunque no herede el historial.
      Dejarla tal cual dice que el código de tu cliente es MIT, que casi nunca es
      lo que se quiere; **pero borrarla a secas tampoco vale**, porque MIT permite
      todo lo que permite *a cambio* de una sola cosa: que su aviso viaje con las
      copias y con las partes sustanciales. Una web nacida de aquí es una de esas
      partes.

      Así que lo que se hace es: **escribe tu `LICENSE`** —la que decidáis, o un
      «todos los derechos reservados» si el repo es privado, que es lo normal en
      la web de un cliente— y **deja el aviso de la plantilla donde se vea**, en
      un `NOTICE` al lado o en un apartado al final de tu propia licencia. Son
      cuatro líneas y es la única obligación que MIT te impone.

      Ojo con el titular al escribir la tuya: el `Copyright (c)` que viene es del
      autor de la plantilla, no tuyo.
- [ ] **El icono de relleno**, si no lo hiciste ya en
      [El icono del sitio](#el-icono-del-sitio). Es el único de
      esta lista que no hace falta recordar: mientras siga puesto,
      `pnpm check:release` no publica.

Y dos cosas que **no** hay que borrar, por si la tentación aparece:

- **[`CONTEXT.md`](CONTEXT.md) y [`docs/contexto/`](docs/contexto/) se
  conservan.** Es tentador vaciarlos —parecen documentación de otro proyecto—,
  pero lo que hay dentro es el porqué de *tu* stack: lo que muerde al subir
  Astro, lo que la puerta no puede ver, lo que Cloudflare hace con las barras
  finales, lo que se midió con `curl` contra el runtime de Workers. Eso sigue
  siendo verdad en tu web, y volver a averiguarlo cuesta días. **Se releen y se
  limpian**, eso sí, igual que `AGENTS.md`: fuera las referencias a los issues
  de aquí y las frases que hablan de la extracción. Igual con los ADR de
  [`docs/adr/`](docs/adr/): son decisiones del stack que tu web hereda, y un ADR
  posterior **revisa** a otro, no lo borra.
- **[`docs/agents/`](docs/agents/) se conserva.** Son los dos ficheros que los
  skills de tu agente leen para saber cómo es este repo: dónde está el tracker y
  dónde la documentación de dominio. Lo que describen —GitHub issues, `gh`, y la
  estructura `CONTEXT.md` → `docs/contexto/` → `docs/adr/`— sigue siendo verdad
  en tu web, así que se releen igual que `AGENTS.md`, no se vacían. Dos cosas
  concretas que tocar al estrenarla: **el aviso de `issue-tracker.md` que empieza
  «Si vienes de `pasito-web`»** se borra, que es andamio de la extracción; y el
  ejemplo de `domain.md` que cita «ADR-0002, la puerta estática sobre oxc» pasa a
  citar un ADR tuyo, o cualquiera.
- **El `.github/` entero.** Los dos workflows son el despliegue y la puerta en
  cada pull request, no ejemplos; y `dependabot.yml` es lo que mantiene vivas
  las dependencias de tu web — borrarlo no se nota el primer día y se nota a los
  seis meses, que es el fallo que esa configuración existe para evitar.

### Y lo que hay que escribir

Borrar el andamio deja un hueco, y es el único trabajo de documentación que la
plantilla no puede hacer por ti: **el vocabulario de tu proyecto**. La plantilla
trae el porqué del *stack* y ni una palabra de tu dominio — no sabe si lo que
publicas son fichas, obras, servicios o sesiones, ni qué significan esos
nombres cuando los usáis tú y tus agentes.

Añade a `CONTEXT.md` una fila por cada tema nuevo que nazca —el índice está
hecho para crecer así, con una fila y no con una sección— y, si el proyecto
tiene media docena de términos con significado propio, escríbelos en un
glosario. No hace falta antes del primer `pnpm check`: hace falta antes de la
segunda persona —o el segundo agente— que toque el repo, que es cuando dos
nombres para la misma cosa empiezan a costar dinero.

## Publicar: los dos secretos del CI

El sitio se publica solo, con cada push a `main`
([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)), y antes de
publicar corre `pnpm check:release`: si la puerta falla, no se despliega nada.

Para que eso funcione hay que dar de alta **dos secretos** en el repositorio,
en *Settings › Secrets and variables › Actions › New repository secret*. Es el
único paso del arranque que no se deduce del código, y el que más fricción da:

### `CLOUDFLARE_API_TOKEN`

1. En el panel de Cloudflare, entra en **Manage Account › API Tokens** (la
   documentación de Workers la llama *Account API tokens*; es la misma página).
2. **Create Token**.
3. En **Permission policies**, abre el desplegable **Custom** y elige **Edit
   Cloudflare Workers**. Es la entrada que Cloudflare prescribe en su propia
   página de Workers con GitHub Actions.
4. **Acota el token a la cuenta** desde la que se despliega, y solo a esa.
5. Cópialo al crearlo. No se vuelve a mostrar.

Dos límites de lo anterior, porque conviene saber qué es documentación y qué no:
Cloudflare **no publica** en esas páginas qué permisos individuales concede esa
entrada —así que se selecciona por su nombre y no reconstruyendo la lista a
mano—, y **no dice nada** sobre permisos adicionales para la subida de *static
assets*. No se ha necesitado ninguno; si algún día un despliegue falla por
permisos, este es el párrafo que hay que corregir.

### `CLOUDFLARE_ACCOUNT_ID`

En el panel: **Account home**, abre la búsqueda (`⌘K` / `Ctrl+K`), escribe
`Copy account ID` y elige el resultado. También está en **Workers & Pages**, en
la tarjeta **Account Details**, con un botón de copiar al lado de **Account
ID**.

La documentación de wrangler marca esta variable como *opcional*. Se da de alta
igualmente: sin ella, un token que alcanza más de una cuenta deja a wrangler sin
saber en cuál publicar, y el fallo aparece en el CI y no en local.

Con los dos secretos puestos y el Worker renombrado, el push a `main` publica.

Mientras falte algo de eso, o siga puesto el
[icono de relleno](#el-icono-del-sitio), **el workflow `Despliegue` de tu repo
sale en rojo en cada push a `main`**, y es lo esperado: lo frena la puerta, o
wrangler sin secretos. Que la plantilla de la que sale tu repo tenga `main` en verde no
quiere decir que el tuyo nazca así: la plantilla no es una web, y en ella ese
workflow no publica —corre solo `pnpm check`—. En tu repo esa excepción no
existe, ni hay nada que borrar para quitarla: se apaga sola porque tu repo no
es plantilla ([`docs/contexto/ci.md`](docs/contexto/ci.md)).

## Las dependencias se actualizan solas (los avisos de seguridad, no)

[`.github/dependabot.yml`](.github/dependabot.yml) viaja con tu repo y no hay
que configurarlo: con el fichero en tu rama por defecto, Dependabot abre **como
mucho una pull request al mes por ecosistema** —las dependencias de pnpm en una,
las acciones de los workflows en otra— con las subidas menores agrupadas dentro,
y `pnpm check` corre en cada una igual que en las tuyas. Un *major* llega en su
propia pull request, y eso es deliberado: subir Astro de major se lee con calma,
no se fusiona de pasada. Si pasa el mes y no aparece ninguna, el log de cada
ecosistema está en *Insights › Dependency graph › Dependabot*.

Lo que **sí** hay que encender a mano, porque es un ajuste del repositorio y no
un fichero que se pueda clonar, son los **avisos de seguridad**: en *Settings*,
busca «Dependabot» en la barra lateral —GitHub ha movido y renombrado esa página
más de una vez— y activa *Dependabot alerts* y *Dependabot security updates*.
Vienen apagados, y en esta plantilla lo están.

No es un extra: la cadencia mensual del fichero está elegida **sabiendo** que un
aviso de seguridad no espera al calendario. Si prefieres dejarlos apagados,
cambia `interval: monthly` por `weekly` en las dos entradas, porque entonces esa
línea es el único canal por el que un CVE puede llegarte.

Y una última cosa, antes de fusionar un bump sin mirarlo: el cuerpo que escribe
el bot no cierra ningún ticket, así que el guard de `pull-request.yml` **lo exime
por autor**. Lo que no se salta es la puerta. El porqué de las dos cosas, y lo
que un bump de `oxlint` puede apagar sin que nada se ponga rojo, en
[`docs/contexto/ci.md`](docs/contexto/ci.md).

## Lo que solo se comprueba con la web publicada

Ninguna de estas la puede hacer la puerta de calidad: su seam es
`dist/`, o sea el disco, y esto es lo que de verdad sirve el CDN y lo que de
verdad llega a un buzón. Es el modo de fallar más desagradable que tiene este
stack: **todo en verde y nada roto, solo que Google no te encuentra y los
mensajes no llegan**.

1. **Manda un mensaje de verdad por el formulario y comprueba que llega — y que
   no cae en spam.** Que el envío responda «correcto» solo dice que Web3Forms lo
   aceptó. Que la ficha aterrice en tu bandeja de entrada depende de tu
   proveedor de correo. Si cae en spam, marca el remitente como fiable antes de
   dar la web por lista. (Sáltate este si no has puesto clave.)
2. **`curl -sI https://tu-dominio.com/robots.txt`** → 200 y **sin** `Location`.
   Lo que se busca es que no haya redirección a `/robots.txt/`: el sitio va con
   barra final en todas sus URLs y esta es la única excepción. Está comprobado
   contra el runtime de Workers en local —la medición, en
   [`docs/contexto/seo.md`](docs/contexto/seo.md)— pero contra el despliegue
   real solo se puede mirar con la web en pie.
3. **`curl -sI https://tu-dominio.com/sitemap-index.xml`** → 200.
4. **Pasa la portada por el
   [Rich Results Test](https://search.google.com/test/rich-results)** de Google,
   que necesita una URL pública y es lo único que confirma que la ficha del
   negocio se entiende al otro lado.
5. **Abre las herramientas de desarrollo, recorre todas las páginas y
   comprueba que no haya ni una cookie ni nada en el almacenamiento local.**
   Esta no se salta nunca, y es la única que vale para toda web nacida de aquí:
   es la afirmación que firman los tres legales y la que sostiene la decisión de
   no llevar banner
   ([ADR-0010](docs/adr/0010-sin-cookies-y-por-tanto-sin-banner.md)). Hasta aquí
   nadie la ha comprobado contra la web real, y con la plantilla sin tocar sale
   bien por construcción — el día que importa es cuando una web ha añadido algo.

   **Y si pusiste token de analítica**, entra en la web y comprueba además que el
   panel de Cloudflare cuenta la visita; tarda un par de minutos en aparecer. Si
   no la cuenta y las cookies siguen vacías, lo primero que hay que mirar es si
   en el panel quedó elegida la inyección automática en vez de la manual.

Hecho esto, el ritual ha terminado.

---

## De dónde sale esto, y trabajar en la plantilla misma

La plantilla se **extrajo** de
[`pasito-web`](https://github.com/agualis/pasito-web), el primer sitio real
construido con este stack, y eso explica su alcance: una plantilla sacada de un
único proyecto es una conjetura, así que aquí solo entró el espinazo —lo que
vale para la segunda web y no solo para la primera—. Nació directamente en
Astro 7 aunque la referencia va en 5, para que la deuda de dos *majors* no la
pagase la primera web que la estrenara.

Si lo que vas a hacer es **cambiar la plantilla** y no estrenarla, el documento
que explica el repo es [`AGENTS.md`](AGENTS.md): la puerta de calidad por
dentro, dónde se escribe un hallazgo nuevo y las convenciones. Los tickets viven
en los [issues](https://github.com/agualis/portfolio-template/issues).
