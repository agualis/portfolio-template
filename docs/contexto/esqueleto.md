# El esqueleto: `astro.config.mjs`, Node y las imágenes

## Por qué `compressHTML: true` y no el `'jsx'` de serie

Astro 7 cambió el valor por defecto a `'jsx'`, que aplica las reglas de espacios
en blanco de JSX. Reproducido en este repo con una página de prueba, mismo
fuente, solo cambiando la opción:

```astro
<p>
  <em>uno</em>
  <em>dos</em>
</p>
```

| `compressHTML` | Sale |
|---|---|
| `'jsx'` (por defecto en 7) | `<p><em>uno</em><em>dos</em></p>` → **«unodos»** |
| `true` (lo que usamos) | `<p> <em>uno</em> <em>dos</em> </p>` → «uno dos» |

`'jsx'` solo conserva el espacio si los dos elementos están en la **misma
línea**; si el separador es un salto de línea, se lo come. En prosa castellana
con enlaces y negritas, el formateador parte esas líneas por su cuenta, así que
el fallo se introduce solo, sin que nadie lo escriba.

Lo decisivo es el modo de fallar: **no rompe el build**. Sale como un error
visual que alguien tiene que cazar leyendo la página, y en una plantilla pensada
para que la use gente que no ha leído este fichero, eso es una trampa. `true`
comprime sin pérdida y el precio es no poder usar las reglas de JSX, que aquí no
hacen falta. La alternativa — dejar `'jsx'` y sembrar `{" "}` a mano — exige
acordarse en cada párrafo.

Si alguna web que nazca de aquí quiere el comportamiento de JSX, es un cambio de
una línea en `astro.config.mjs`.

---

## Por qué Node 24 y no la LTS del día

El criterio es «lo más actual que soporten todos los sitios», y los sitios son
tres: Astro, GitHub Actions y Cloudflare. **El que manda es Cloudflare**, y no
va por donde va Node.

A fecha de esta nota (diciembre de 2026), la LTS activa de Node es la **26**
(Lithium, v26.14.0). Pero la imagen de compilación de Workers Builds
[dice](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/):

> The build image preinstalls Node.js 22.23.4 and 24.22.1.

Su valor por defecto es **24.22.1** y **no menciona ninguna versión por encima
de 24**. Honra `.nvmrc`, `.node-version` y `NODE_VERSION`, pero la página **no
dice qué pasa si pides una versión que no viene preinstalada**: ni que se baje
al vuelo ni que falle. Así que con `.nvmrc: 26` el despliegue entra en terreno
no documentado, y eso en la pieza que publica la web es un riesgo que no paga
la pena por un *major*.

Y hay una razón para no esperar que eso cambie pronto: Cloudflare avisa de que
los saltos de *major* van «to the next stable long-term support (LTS) version
with 3 months' notice». Es decir, **Cloudflare va una LTS por detrás a
propósito**. La plantilla hace lo mismo y por el mismo motivo.

Coincidencia que conviene saber: las dos versiones que Cloudflare preinstala
—22.23.4 y 24.22.1— **satisfacen las dos el `engines` del proyecto**, porque el
suelo de Astro es exactamente `>=22.23.4`. La 22 está justo en la raya: un
parche menos y no serviría. De ahí el reparto, que no es redundancia:

- **`.nvmrc` = `24`** → la versión en la que se desarrolla, se compila en CI y
  se despliega. Una sola, la misma en los tres sitios.
- **`engines.node` = `>=22.23.4`** → el mínimo que de verdad funciona. No es el
  número que usamos, es la frontera por debajo de la cual el build rompe.

**Cuándo revisar esto**: cuando Cloudflare anuncie en su *changelog* el salto a
la siguiente LTS. Entonces se sube `.nvmrc` y nada más, porque `engines` solo
cambia si Astro sube su suelo.

Otro dato de la misma página que muerde al #5 y al #6: la imagen trae **pnpm
9.10.0** por defecto, y este repo va en 10.28.1. Lo que gana es el campo
`packageManager` de `package.json` (Corepack lo mira antes que a la imagen), así
que ese campo no es decorativo: es lo que evita que Cloudflare compile con un
pnpm distinto del local.

---

## `image.responsiveStyles` no hace nada sin `image.layout`

Pasito lleva `image: { responsiveStyles: true }` y nada más. Al verificar la
opción en 7 salió la letra pequeña, en los tipos de la propia Astro
(`astro/dist/types/public/config.d.ts`):

> This option is only used when `layout` is set to `constrained`, `full-width`,
> or `fixed` using the configuration or the `layout` prop on the image
> component.

Sin `layout` —ni en la configuración ni en la prop de cada `<Image />`— la
opción está **inerte**. Es decir: el ajuste que se extrajo de la referencia
porque «optimiza las imágenes» no estaba optimizando nada por sí solo allí
tampoco. Es el peor tipo de configuración: la que parece activa y no lo está, y
que nadie revisa porque ya está puesta.

Aquí las dos van juntas, con `layout: "constrained"`: la imagen se adapta a su
hueco manteniendo la proporción, sin pasar de su tamaño original. Es el valor
que corresponde a un sitio de escaparate y es el que evita el problema real,
servir imágenes enormes a pantallas pequeñas. Se puede sobrescribir imagen a
imagen con la prop `layout`.

Dos notas para después: `image.objectFit` también exige `layout`, y la web que
estrene la plantilla (#11) es la primera que tendrá imágenes de verdad con las
que comprobar que esto se ve como se espera. Hasta entonces, la decisión está
verificada en la documentación pero no a ojo.

---

## `trailingSlash: "always"` + `build.format: "directory"`

→ **[ADR-0001](../adr/0001-una-forma-canonica-por-url.md)**, que es donde vive
esta decisión y el único sitio donde se razona.

El resumen, para no tener que abrirlo: no son dos ajustes independientes, es
**una** decisión, y de ella cuelgan la normalización de rutas del chequeo (#3) y
el `html_handling` de Cloudflare (#5). Si se cambia una de las dos opciones, hay
que revisar las tres.

