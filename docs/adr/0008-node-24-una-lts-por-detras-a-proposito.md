# ADR-0008 — Node 24: una LTS por detrás, y el techo lo pone el hosting

Status: Accepted (2026-12-03)
Owner: desarrollador

## Contexto

Una plantilla tiene que fijar una versión de Node, porque la que no se fija es
la que tenga instalada quien pase por ahí, y eso convierte «funciona en mi
máquina» en el modo normal de trabajar. La pregunta es cuál.

El reflejo es «la LTS activa», y aquí ese reflejo falla. A fecha de esta
decisión la LTS activa de Node es la **26** (Lithium, v26.14.0), pero la versión
no la decide Node: la decide **el sitio más restrictivo de los tres por los que
pasa el código** —Astro, GitHub Actions y Cloudflare—, y el restrictivo es
Cloudflare.

La imagen de compilación de Workers Builds
[documenta](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/):

> The build image preinstalls Node.js 22.23.4 and 24.22.1.

Su valor por defecto es **24.22.1** y **no menciona ninguna versión por encima
de 24**. Honra `.nvmrc`, `.node-version` y `NODE_VERSION`, pero la página **no
dice qué pasa si se pide una versión que no viene preinstalada**: ni que se
descargue al vuelo, ni que falle. Así que pedir la 26 mete el despliegue en
terreno no documentado, y hacerlo en la pieza que publica la web es un riesgo
que no paga la pena por un *major*.

Y hay un motivo para no esperar que eso cambie pronto, que es el que convierte
un dato en un criterio: Cloudflare avisa de que sus saltos de *major* van «to
the next stable long-term support (LTS) version with 3 months' notice». Es
decir, **Cloudflare va una LTS por detrás a propósito**.

## Decisión

**La plantilla va en Node 24 y acompaña a Cloudflare en su retraso deliberado,
en vez de ir a la LTS del día.**

El reparto en dos ficheros no es redundancia: son dos números distintos que
responden a dos preguntas distintas.

| Dónde | Valor | Qué significa |
|---|---|---|
| `.nvmrc` | `24` | la versión en la que se desarrolla, se compila en CI y se despliega. Una sola, la misma en los tres sitios |
| `engines.node` | `>=22.23.4` | el mínimo que de verdad funciona. No es el número que usamos: es la frontera por debajo de la cual el build rompe, y lo pone Astro ([ADR-0006](0006-astro-7-como-version-de-partida.md)) |

Y una coincidencia que conviene conocer porque es la que hace que todo encaje:
**las dos versiones que Cloudflare preinstala satisfacen el `engines` del
proyecto**, porque el suelo de Astro es exactamente `>=22.23.4`. La 22 está
justo en la raya — un parche menos y no serviría.

De la misma página sale un dato que no es de Node y muerde igual: la imagen trae
**pnpm 9.10.0** por defecto y este repo va en 10.28.1. Lo que gana es el campo
`packageManager` de `package.json`, porque Corepack lo mira antes que a la
imagen. Ese campo **no es decorativo**: es lo que evita que el hosting compile
con un gestor de paquetes distinto del local.

## Consecuencias

### El número vive en un sitio, y el CI tiene que leerlo de ahí

`.nvmrc` es la fuente, y los workflows leen ese fichero en vez de repetir el
número. Escrito a mano en los dos sitios, nada impide que divergan, y el fallo
aparecería en el despliegue y no antes.

### Se renuncia a lo que traiga la LTS nueva

Cualquier API o mejora de rendimiento que llegue con la 26 no está disponible
hasta que Cloudflare se mueva. Para una web estática de escaparate eso no cuesta
nada: el código que corre en Node es el build y un script de chequeo, no un
servidor.

### El suelo y el techo los ponen dos sitios distintos, y eso hay que recordarlo

El suelo lo pone Astro y el techo el hosting. Son independientes, y una
actualización de cualquiera de los dos puede estrechar el hueco sin que la otra
se mueva. Si alguna vez el suelo de Astro sube por encima de lo que preinstala
Cloudflare, no hay hueco: manda el hosting, y lo que se queda atrás es la
versión de Astro.

## Cuándo deja de valer

El disparador es concreto, externo y observable, que es lo que una decisión de
versión necesita para no quedarse congelada por inercia:

> **Cuando Cloudflare anuncie en su *changelog* el salto a la siguiente LTS.**
> Entonces se sube `.nvmrc` y nada más — `engines` solo cambia si Astro sube su
> suelo.

Y dos disparadores menores:

- **Si Cloudflare documenta qué hace con una versión no preinstalada** y resulta
  que la descarga, el argumento central se cae: entonces se puede pedir la LTS
  del día sin entrar en terreno no documentado.
- **Si el hosting deja de ser Cloudflare**
  ([ADR-0004](0004-hosting-cloudflare-workers-static-assets.md)), este ADR se
  queda sin su razón de ser: el techo lo pondría otro, y habría que volver a
  buscar cuál es el sitio más restrictivo.

**No deja de valer** porque salga una LTS nueva de Node. Eso es exactamente lo
que esta decisión dice que hay que ignorar.

## Verificación

- Las versiones preinstaladas y el pnpm de la imagen, leídos de la documentación
  de Workers Builds citada arriba — no de memoria.
- El suelo de Astro, con `npm view astro@latest engines`, que es la única fuente
  que lo dice con exactitud.
- `pnpm check` en verde en local sobre Node 24, y en el CI leyendo `.nvmrc`.

Lo que **no** está medido: que la 26 falle en el despliegue. No se ha probado, y
el argumento no es que falle — es que **la documentación no dice qué hace**, que
es un motivo distinto y más débil. Si alguien lo prueba, el resultado entra en
este ADR.
