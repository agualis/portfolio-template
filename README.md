# portfolio-template

Plantilla de arranque para webs estáticas de escaparate (portfolios, webs de
autónomo, folletos informativos sin CMS ni backend). Extraída de
[`pasito-web`](https://github.com/agualis/pasito-web), que es el primer sitio
real construido con este stack.

> **Estado: semilla.** El repo tiene ya su capa de orientación para agentes
> ([`AGENTS.md`](AGENTS.md), [`CLAUDE.md`](CLAUDE.md)) y la lista de tickets en
> los *issues*. El espinazo se implementa ticket a ticket.
>
> Si vas a trabajar aquí, **empieza por [`AGENTS.md`](AGENTS.md)**: dice dónde
> está el proyecto del que se extrae todo y cómo abrir la sesión.

## Qué pretende ser

El **espinazo de infraestructura** de una web estática, no un tema ni un diseño:

- Astro 7 estático + pnpm.
- Una puerta de calidad determinista (`pnpm check`) que falla ante enlaces
  internos rotos y rutas de navegación sin página.
- Despliegue en Cloudflare Workers static assets con un push a `main`.
- La capa de harness para agentes (`AGENTS.md`, `CONTEXT.md` + `docs/contexto/`,
  `docs/adr/`).
- La capa legal y de contacto para autónomos en España: aviso legal,
  privacidad, cookies, consentimiento RGPD y formulario sin backend.

## Qué deliberadamente NO es

- **No trae modelo de contenido.** Las colecciones de `pasito-web` (`terapias`,
  `grupos`, con sus enums de color y sus modos de lectura) están talladas a
  medida de ese proyecto. Cada web define las suyas.
- **No trae diseño ni paleta.** Solo un layout mínimo y legible.
- **No es un `create-*` ni un paquete publicado.** Es un *template repository*
  de GitHub: se usa con "Use this template" y un ritual de arranque documentado.

## Decisiones de partida

| Decisión | Valor | Por qué |
|---|---|---|
| Versión de Astro | **7.x** | Pasito nació en Astro 5; arrancar en 5 sería nacer dos *majors* por detrás y que la deuda la pague la primera web que use la plantilla. |
| Alcance inicial | **Solo espinazo** | Una plantilla sacada de un único proyecto es una conjetura. Se estrena de inmediato con una web real y lo que esa web necesite de verdad vuelve aquí. |
| Capa legal y formulario | **Incluida** | Es lo más reutilizable que tiene pasito y toda web de autónomo español la necesita igual. |
| Tracker de tickets | **GitHub issues** | A diferencia de pasito, que los lleva en markdown local bajo `.scratch/`. `docs/agents/issue-tracker.md` tiene que reflejarlo. |

El *por qué* de cada decisión estructural irá quedando en `docs/adr/` a medida
que se implemente.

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
   [`src/config.ts`](src/config.ts), sustituyendo `undefined`.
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

### Y después, prueba un envío real

Este paso no se automatiza y conviene no saltárselo:

> **Manda un mensaje de verdad por el formulario ya publicado y comprueba que
> llega — y que no cae en spam.**

Que el envío responda «correcto» solo dice que Web3Forms lo aceptó. Que la ficha
aterrice en tu bandeja de entrada y no en el correo no deseado depende de tu
proveedor de correo, y es el fallo silencioso perfecto: todo en verde y tú sin
recibir nada. Si cae en spam, marca el remitente como fiable antes de dar la web
por lista.

> Estos dos pasos van aquí porque el ritual de arranque todavía no existe: lo
> monta el issue #11, y le toca **mover** esta sección a su orden —después de
> rellenar `config.ts` y antes de publicar—, no volver a escribirla.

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
   Para ponerla, deja el fichero en `src/assets/` y descomenta las dos líneas de
   `src/imagen-og.ts`.

Si hay local a la calle, además: `CONTACTO.direccion`, `cp`, `coords`,
`mapsUrl` y `HORARIO`. Todos opcionales, y lo que falte simplemente no se
publica — un JSON-LD con campos vacíos es peor que no tenerlo.

### Y una vez publicado, dos `curl`

No se automatizan porque la puerta de calidad mira `dist/` y esto es lo que de
verdad sirve el CDN. Es el fallo silencioso perfecto: no rompe el build, no
rompe ninguna página, y Google no encuentra el sitemap.

```sh
curl -sI https://tu-dominio.com/robots.txt          # 200, sin Location
curl -sI https://tu-dominio.com/sitemap-index.xml   # 200
```

Lo que se busca en la primera es que **no** haya redirección a `/robots.txt/`:
el sitio va con barra final en todas sus URLs y esa es la única excepción. Está
comprobado contra el runtime de Workers en local —la medición, en
[`docs/contexto/seo.md`](docs/contexto/seo.md)— pero contra el despliegue real
solo se puede mirar con la web en pie.

Y el tercer paso, que no es un `curl`: pasar la portada por el
[Rich Results Test](https://search.google.com/test/rich-results) de Google, que
necesita una URL pública y es lo único que confirma que la ficha del negocio se
entiende al otro lado.

> Esta sección va aquí por lo mismo que la del formulario: el ritual de arranque
> lo monta el issue #11, y le toca **mover** estos pasos a su orden, no volver a
> escribirlos.

## Orden de trabajo

Los tickets viven en los [issues](https://github.com/agualis/portfolio-template/issues).
Las dependencias están dentro de cada uno; este es el camino corto:

```
#13 AGENTS.md + CLAUDE.md ── hecho: el repo ya se explica a sí mismo
 │
#1 esqueleto Astro 7 ── hecho: Astro 7.4.14 sobre Node 24
 ├─ #4 config.ts + layout ──┬─ #3 check.mjs ──┐  ── hechos los dos
 │                          ├─ #8 legales     │  ── hecho: los tres, desde config.ts
 │                          ├─ #9 formulario  │  ── hecho el cableado; el envío real, al publicar
 │                          └─ #10 SEO        │  ── hecho el cableado; el curl contra el host real y el validador de Google, al publicar
 ├─ #2 puerta estática ── hecho: pnpm check ─┤
 └─ #5 Cloudflare ── hecho: wrangler.jsonc ─┬┘
                                            └─ #6 CI ── hecho: deploy + PR
#7 harness IA      → en paralelo, desde el principio
#12 ADRs semilla   → al final de #1 y #5
#11 ritual de arranque → el último
```

`#2`, `#11` y `#13` son trabajo nuevo: no existen en `pasito-web`. El resto es
extracción, y cada issue dice de qué fichero sale.

Hay dos puertas: `pnpm check` antes de cada commit y `pnpm check:release` antes
de publicar, más exigente. Qué exige cada una se mantiene en un solo sitio, y no
es este: la tabla está en
[`AGENTS.md`](AGENTS.md#la-puerta-de-calidad) y el porqué en
[ADR-0002](docs/adr/0002-puerta-estatica-sobre-oxc.md).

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

> Falta el tercer paso, que no es un secreto: **renombrar el Worker** en
> [`wrangler.jsonc`](wrangler.jsonc). Viene como `plantilla-sin-renombrar` a
> propósito, para que se vea en la primera línea de la salida del despliegue si
> nadie lo ha tocado. El ritual de arranque completo lo monta el issue #11.
