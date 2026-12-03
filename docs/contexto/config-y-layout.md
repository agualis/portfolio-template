# `config.ts` y el layout mínimo

## `config.ts`: tres sitios donde la referencia duplicaba un dato

La convención «ningún dato del sitio dos veces» (AGENTS.md) se aplicó al portar
`src/config.ts`, y al hacerlo salieron tres copias que en la referencia pasan
desapercibidas porque los dos valores coinciden. Quedan anotadas para que no se
«arreglen» de vuelta:

- **El teléfono estaba dos veces**, como `telefono` («692 622 220») y
  `telefonoLink` («+34692622220»): el mismo número en dos formatos. Aquí vive
  solo en `telefono`, y el enlace lo compone `hrefTelefono()` quitando lo que no
  es dígito y poniendo delante `prefijoPais` (España por defecto). El modo de
  fallar de la versión duplicada es el malo: se actualiza uno y no el otro, y el
  botón de llamar marca el número viejo durante meses sin que nada falle.
- **La ciudad estaba dos veces**, en `SITE.ciudad` y en `CONTACTO.ciudad`. Se
  queda en `SITE.ciudad` y de ahí la leen el `address` del pie y el `areaServed`
  del JSON-LD (#10). `CONTACTO` guarda solo lo que es propio de la dirección
  postal, calle y CP.
- **Las rutas legales estaban escritas en el pie**, no en la configuración. Van
  en `RUTAS_EXTRA`, que es a la vez la franja secundaria del pie y la lista de
  rutas fuera de `NAV` que #3 cuenta para la cobertura.

Y una decisión que no es de duplicación sino de **modo de fallar**: los campos
opcionales de `CONTACTO` se entregan **comentados**, no con un valor de ejemplo.
Un marcador que se olvida de borrar acaba publicado —«Calle Falsa 123» en una
web real—, y uno comentado simplemente no existe. Esto también hace que el
estado por defecto del repo sea el caso que el #4 pedía comprobar: el sitio
construye con `CONTACTO` reducido a solo `email`.

## La cabecera de la plantilla no lleva JavaScript

La de la referencia trae hamburguesa, submenús al hover, cierre con Escape y
clic fuera: unas 70 líneas de script y un *breakpoint* en 1160px **calculado a
mano para seis enlaces y un botón** concretos. Nada de eso se puede portar a una
plantilla, que no sabe cuántos enlaces va a tener: el mismo corte con nueve
enlaces deja la fila partida y con tres desperdicia el ancho.

Aquí la navegación es una lista anidada que se reparte en varias líneas cuando
no cabe (`flex-wrap`), con los hijos sangrados y siempre visibles. Funciona con
teclado, con lector de pantalla y sin JS, y se comporta igual con tres enlaces
que con doce. La primera web que necesite un menú plegable lo añade cuando ya
conoce su menú de verdad, que es cuando ese *breakpoint* se puede calcular.

## El layout no pone `og:image` por defecto

La referencia usa su ilustración de portada como imagen de respaldo al
compartir. La plantilla no trae imágenes, y un `og:image` apuntando a un fichero
que no existe es **peor** que no ponerlo: las redes sociales pintan un hueco
roto en vez de ignorar la etiqueta. Sin la prop `imagen`, `BaseLayout` no emite
ni `og:image` ni `twitter:card`. Quien estrene la plantilla (#11) es quien tiene
una imagen de verdad que poner.

**El #10 tenía que decidir si se genera una por defecto, y decidió que no**: se
entrega el cableado —`src/imagen-og.ts`, una línea que apunta a un fichero de
`src/assets/`— y no la imagen. Una de relleno que alguien se olvida de sustituir
se publica justo donde más se ve, que es la tarjeta de WhatsApp. El razonamiento
entero y lo que se midió al cablearla están en [`seo.md`](seo.md).

