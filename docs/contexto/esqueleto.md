# El esqueleto: `astro.config.mjs`, Node y las imágenes

## Por qué `compressHTML: true` y no el `'jsx'` de serie

→ **[ADR-0007](../adr/0007-compresshtml-true-contra-el-defecto-nuevo-de-astro-7.md)**,
que es donde vive esta decisión y el único sitio donde se razona. Lleva dentro
la medición: la misma página construida con las dos opciones y el HTML que sale
de cada una.

El resumen, para no tener que abrirlo: Astro 7 cambió el defecto a `'jsx'`, que
**se come el espacio entre dos elementos separados por un salto de línea** —y el
salto lo mete el formateador, no quien escribe la frase—. De las opciones en
las que esta plantilla no usa el defecto, es la única donde **Astro se movió y
la plantilla se quedó**; las demás eligen sobre un defecto que nunca cambió. Por
eso tiene ADR: para que nadie lo «arregle» devolviéndolo al defecto nuevo. (La
lista de cuáles son vive en el ADR, no aquí: una cuenta escrita en dos sitios
es el bug que este repo persigue.)

---

## Por qué Node 24 y no la LTS del día

→ **[ADR-0008](../adr/0008-node-24-una-lts-por-detras-a-proposito.md)**, que es
donde vive esta decisión y el único sitio donde se razona. Lleva dentro las
versiones que preinstala la imagen de Workers Builds, el reparto entre `.nvmrc`
y `engines.node`, y lo del `packageManager` frente al pnpm de la imagen.

El resumen, para no tener que abrirlo: **el techo lo pone Cloudflare, no Astro**,
y Cloudflare va una LTS por detrás a propósito. La plantilla hace lo mismo y por
el mismo motivo. El disparador de revisión es concreto: cuando Cloudflare anuncie
en su *changelog* el salto a la siguiente LTS, se sube `.nvmrc` y nada más.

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

