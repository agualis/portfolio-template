# ADR-0003 — El ritual de arranque es una checklist que lee un humano, no un script que sustituye

Status: Accepted (2026-12-03)
Owner: desarrollador

## Contexto

El [#11] convierte un repo copiable en una plantilla de verdad, y su parte
técnica es una pregunta que se podía responder de dos maneras: **cómo se
personaliza una web recién estrenada**.

Lo que hay que personalizar está acotado y es conocido: los campos de
`src/config.ts` —dominio, identidad, contacto, titular, navegación—, el `name`
de `wrangler.jsonc` y el de `package.json`, la clave de Web3Forms, el
`TIPO_ENTIDAD` del JSON-LD, y el borrado del andamio que la plantilla arrastra
(la sección `ANDAMIO TEMPORAL` de `AGENTS.md`, con la ruta absoluta de la
máquina del autor, el hook que la vigila y su directorio adicional).

Eso se puede automatizar. Un `scripts/init.mjs` que pregunte y sustituya es más
cómodo que una lista, no es difícil de escribir y es lo que hacen casi todas las
plantillas que uno se encuentra.

Las dos restricciones que mueven la decisión no son de comodidad:

- **El repo solo se va a estrenar dos veces en el horizonte conocido.** Esta
  plantilla nace de un único proyecto real (`pasito-web`), y su propio alcance
  —«solo espinazo»— se eligió porque una plantilla sacada de un único proyecto
  es una conjetura. Con dos usos previstos no hay muestra para saber qué parte
  del ritual es repetitiva de verdad.
- **Lo que hay que rellenar cambia, y el que cambia no es el script.** Añadir un
  campo a `config.ts` es la operación más corriente del repo: la hicieron el #4,
  el #8, el #9 y el #10. Un script de arranque que pregunte campo a campo se
  queda corto en cuanto alguien añade uno, y **se queda corto en silencio**: no
  falla, no avisa, simplemente deja ese campo sin preguntar y la web se publica
  con el marcador puesto. Es el modo de fallar que este repo persigue en todas
  las demás decisiones (el `og:image` roto, el `tel:` que marca el número
  viejo, la ruta declarada y sin construir), y aquí lo introduciríamos a mano.

Una checklist no tiene la segunda propiedad. **Puede envejecer, pero no puede
desincronizarse en silencio**, porque quien la ejecuta está mirando el fichero
mientras la lee: si `config.ts` tiene un campo que la lista no menciona, lo ve.
Y la lista no es la única defensa: la puerta de calidad ya ataja los marcadores
que importan —`https://ejemplo.com` rompe la coherencia de dominio de
`scripts/check.mjs`— y `plantilla-sin-renombrar` está escrito para que se lea en
la primera línea del despliegue.

## Decisión

**El ritual de arranque es documentación ejecutada por una persona: una lista
de pasos numerados en el README, con una checklist de «qué borrar». No hay
`scripts/init.mjs`, ni plantillas con marcas de sustitución, ni un paso de
andamiaje.**

Cuántos pasos son no se escribe aquí, y la omisión es deliberada: esta frase
dijo «once» y luego «doce» en dos tickets seguidos, y las dos veces hubo que
editarla desde otro ticket que no iba de esto. Es la misma regla que esta
decisión ya aplicaba a sus propias anclas, abajo — la lista crece y la cifra
caduca sola.

Con ello, el README deja de ser la lista de trabajo de la plantilla —que es lo
que era mientras se construía— y pasa a estar escrito para quien la estrena.

**El disparador de revisión queda escrito, que es la mitad que suele faltar:**
si al estrenar la **tercera** web la checklist se nota repetitiva, entonces se
escribe el script. El [#11] recomendaba la segunda; se mueve a la tercera por su
propio argumento —«dos usos son poca base para automatizar un ritual»—: la
segunda web es el primer momento en que la lista se repite, y una sola
repetición es justo la evidencia que no basta. Con la tercera hay dos
repeticiones y, más importante, hay constancia de **qué** se repitió.

## Consecuencias

### El arranque es más largo y eso se dice en voz alta

Estrenar la plantilla cuesta una sesión de trabajo, no un comando. El README lo
declara arriba, entre lo que la plantilla **no** hace, junto a que no trae
modelo de contenido ni diseño: es más barato decepcionar en el primer párrafo
que en la tercera hora de uso.

### La checklist hereda una obligación de mantenimiento

Que no se desincronice en silencio no quiere decir que no envejezca. Dos cosas
la mantienen honesta y conviene no perderlas de vista:

- Los `grep` que ofrece están **comprobados contra el repo** y con sus cuentas
  escritas (dieciséis referencias a issues en el código, cinco marcadores en
  `config.ts`). Una cuenta que deja de cuadrar es la señal de que la lista se ha
  quedado atrás.
- La casilla del andamio y la propia sección de `AGENTS.md` **se apuntan la una
  a la otra**, para que borrar una sin la otra se note.

### Lo que hereda cada web que nazca de aquí

Un README que hay que reescribir —está en la checklist— y ningún código de
andamiaje que mantener ni que borrar. Esa es la ventaja silenciosa de no haber
escrito el script: no hay un `scripts/init.mjs` inútil viajando en el repo de
cada web estrenada, pidiendo a gritos que alguien lo ejecute por segunda vez.

### Deudas que esto deja abiertas

- **La primera casilla no está automatizada ni vigilada**: borrar la sección
  `ANDAMIO TEMPORAL` de `AGENTS.md` y, con ella, `guard-referencia.sh`, su hook
  y el directorio adicional de `.claude/settings.json`. Si alguien se la salta,
  nada falla: la web se publica con la ruta del ordenador de otra persona en su
  documentación. Es el punto más débil de esta decisión, y la razón de que esa
  casilla vaya primera y con el porqué escrito.
  *Pagada en parte con el #50*: la ruta ya no vive en ningún fichero
  versionado y `pnpm check` falla si vuelve a entrar, así que saltarse la
  casilla deja un andamio sobrante, no la ruta de nadie. El detalle, en la
  adenda del [ADR-0012](0012-repo-publico-con-licencia-mit.md).
- **El recorrido completo del README por alguien que no ha visto el repo está
  sin medir.** Lo que se ha comprobado es cada afirmación verificable por
  separado (los `grep`, los enlaces, las anclas, que `pnpm check` sale verde sin
  tocar nada); lo que no se ha hecho es sentar a alguien delante. Hasta que
  ocurra con la segunda web, esa casilla del [#11] está afirmada y no medida.

## Cuándo deja de valer

El disparador está en la decisión y se repite aquí porque es lo que se viene a
buscar: **cuando al estrenar la tercera web la checklist se note repetitiva.**
Con la tercera hay dos repeticiones y, más importante, hay constancia de **qué**
se repitió — que es lo que un script necesita saber para no quedarse corto.

Y dos disparadores que no son la cuenta de usos:

- **Si la plantilla pasa a usarla alguien que no la escribió.** El argumento de
  la checklist —que no se desincroniza en silencio porque quien la ejecuta está
  mirando el fichero— supone un lector que entiende lo que mira.
- **Si `src/config.ts` crece hasta que la lista no quepa de un vistazo.** Lo que
  hace honesta a la checklist es poder compararla con el fichero; una lista de
  cuarenta campos ya no se compara, se obedece a medias.

## Verificación

- `pnpm check` en verde con la plantilla sin tocar, que es lo que el paso 1 del
  ritual promete.
- Los dos `grep` de la checklist, ejecutados contra el repo: dan exactamente las
  cuentas que el README dice que dan.
- Las anclas internas del README y sus enlaces relativos resuelven (la cuenta
  no se escribe: el ritual gana pasos y la cifra caduca sola).
- `gh repo view --json isTemplate` → `true`.

[#11]: https://github.com/agualis/portfolio-template/issues/11
