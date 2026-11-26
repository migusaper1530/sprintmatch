# SprintMatch

Aplicación web para planificar sprints de programación y asignar tareas mediante afinidad, esfuerzo y capacidad. Interfaz en español, React y Node.js, datos persistentes en SQLite y asignación con programación entera mixta (GLPK).

## Demostración pública para la exposición

**Abrir:** https://migusaper1530.github.io/sprintmatch/
**Repositorio:** https://github.com/migusaper1530/sprintmatch

La edición de GitHub Pages abre directamente una demostración con **datos sintéticos**: proyecto Biblioteca digital, cuatro integrantes ficticios, ocho tareas y 42 horas de esfuerzo. Las encuestas iniciales están completas. La asignación se calcula realmente en el navegador mediante GLPK.js/WebAssembly usando el mismo modelo que el servidor; no es un resultado fijo.

### Recorrido de presentación

1. En **Asignación**, pulsa **Generar asignación**. El caso inicial alcanza 720 puntos y 90 de afinidad media.
2. Revisa cada tarea para explicar la fórmula 60 % interés / 40 % facilidad y compara la carga por integrante.
3. Pulsa **Confirmar distribución** y abre **Tablero**. Actualiza el estado de las tareas.
4. Usa **Reiniciar demo** para recuperar los datos iniciales. Cambia capacidades desde **Equipo** antes de confirmar para mostrar un reparto diferente o un caso sin solución.
5. Usa **Ver como** para simular cómo un integrante responde la encuesta. **Generar respuestas sintéticas** reemplaza y entrega las valoraciones de todos; requiere confirmación y una encuesta abierta.
6. Puedes crear proyectos, sprints, tareas, etiquetas e integrantes ficticios. Tras añadir un integrante, inclúyelo en el sprint desde **Equipo**.

**Límites de esta edición:** se guarda en localStorage de cada navegador. No hay registro real, contraseñas ni invitaciones entre computadoras. Cambiar de integrante es una simulación para la exposición. Los datos no se envían a una API y no se comparten con otros visitantes. Borrar los datos del sitio elimina la demostración local. La versión completa con cuentas, invitaciones y SQLite permanece en este repositorio para ejecutarse con Node.js.

### Compilar y revisar GitHub Pages localmente

```sh
npm ci
npm test
npm run build:pages
npm run preview:pages
```

Abre http://127.0.0.1:4191/sprintmatch/. El comando de compilación usa `.env.pages`, la ruta base `/sprintmatch/` y copia el aviso de licencia de GLPK a `dist/licenses/GLPK.txt`. El workflow `.github/workflows/pages.yml` prueba y publica cada cambio de `main` mediante GitHub Actions. La fuente de Pages debe ser **GitHub Actions**. Si cambia el nombre del repositorio, actualiza `base` en `vite.config.js`.

## Ejecutar desde VS Code

Instala **Node.js 24 LTS o posterior** desde [nodejs.org](https://nodejs.org/). No necesitas Python, MATLAB ni configurar una base de datos externa.

Abre esta carpeta en VS Code, abre una terminal y ejecuta:

```sh
npm install
npm run dev
```

Entra a [http://localhost:4190](http://localhost:4190). Deja la terminal abierta. Ctrl+C detiene el servidor. El desarrollo recarga la interfaz al guardar archivos; si cambias archivos del servidor, reinicia `npm run dev`.

Abre una terminal en la carpeta donde clonaste este repositorio.

En Windows usa `cd` con la ruta en la que guardes la carpeta, y los mismos comandos npm.

## Primer recorrido

- Pulsa **Probar un proyecto de ejemplo** para entrar a un proyecto aislado con cuatro integrantes, ocho tareas y encuestas de ejemplo completas. No se comparte con otras demostraciones.
- En **Asignación**, pulsa **Generar asignación**, inspecciona la afinidad por tarea y las horas por persona, y confirma la distribución para habilitar el tablero.
- Para empezar con tus datos, cierra la sesión de ejemplo, crea una cuenta, crea un proyecto e invita a tu equipo. Las cuentas nuevas comienzan sin datos de demostración.
- El creador administra el proyecto; los miembros evalúan tareas y actualizan sus propias tareas asignadas.
- Los enlaces de invitación vencen a los siete días y pueden revocarse. El usuario debe iniciar sesión antes de aceptar.
- Crea un sprint, registra tareas y esfuerzo, configura participantes y capacidad, y abre la encuesta desde **Opciones del sprint** (tres puntos junto a Añadir tarea).
- Cada participante responde todas las tareas y entrega la encuesta. Las respuestas de otros integrantes permanecen privadas.
- Cambiar alcance, título, descripción o esfuerzo exige una nueva evaluación de la tarea. Las propuestas anteriores se invalidan.

## Ayuda integrada

El icono **?** de la barra superior y **Cómo funciona la asignación** abren una guía con tres secciones: **Asignar tareas**, **Afinidad y horas** y **Modelo de asignación**. Incluye el recorrido desde la preparación hasta el tablero, la fórmula 60/40, ejemplos de capacidad y el resultado inicial de los cuatro estudiantes ficticios.

## Modelo de asignación

```text
Afinidad = 15 × (interés − 1) + 10 × (5 − dificultad)
```

Interés y dificultad se califican de 1 a 5: 60 % interés y 40 % facilidad, normalizados a 0–100. El esfuerzo se mide en horas, en incrementos de media hora. Cada tarea tiene un responsable y es indivisible.

Se maximiza la suma de afinidades con límites de horas y de tareas por integrante. Si hay un óptimo, una segunda optimización minimiza la mayor proporción de capacidad utilizada sin reducir la afinidad. No se promete unicidad del reparto cuando persisten empates.

El cálculo se ejecuta en un worker para no bloquear las peticiones. Cada fase tiene un límite de 3 segundos; una solución factible sin optimalidad demostrada se identifica expresamente. Si no hay solución, no se confirma un reparto inválido. Los límites de esta primera versión son 25 integrantes por proyecto y 100 tareas por sprint.

## Datos y acceso desde otros equipos

La base de datos se crea automáticamente en `data/sprintmatch.sqlite`; los archivos WAL/SHM asociados son normales. Contraseñas con scrypt y sal aleatoria, sesiones de siete días con cookie HttpOnly y comprobación de pertenencia en el servidor. No subas `data/` a Git. Detén el servidor antes de copiar esa carpeta para respaldarla.

Por defecto se escucha solo en esta computadora. Para que integrantes de una **red local de confianza** accedan al mismo servidor, arráncalo con `HOST=0.0.0.0` y comparte su dirección IP, no localhost. En PowerShell:

```powershell
$env:HOST="0.0.0.0"
npm run dev
```

Usa una URL como `http://192.168.1.20:4190` tanto para entrar como para generar invitaciones. La IP es un ejemplo: sustituye por la del equipo servidor. El firewall debe permitir el puerto. No se abrió ningún puerto ni se cambió el firewall automáticamente.

Para publicarlo en Internet se necesita un servidor Node con disco persistente, HTTPS y `COOKIE_SECURE=true`. GitHub Pages publica la demostración local descrita arriba; no ejecuta este backend.

No se incluyen envío de correo, verificación de email, recuperación de contraseña, integraciones GitHub ni edición manual de una distribución. La invitación se comparte copiando su enlace. El esfuerzo es común por tarea; no se calcula una duración distinta por persona ni se agregan capacidades entre proyectos simultáneos.

## Compilar y probar

```sh
npm test
npm run build
npm start
```

`npm start` sirve la compilación y la API en el mismo puerto 4190. Para cambiarlo, define `PORT`. Para pruebas puedes definir `DB_PATH` con otra ruta.

Las pruebas cubren el modelo frente a enumeración independiente, capacidades, tareas indivisibles, desempate, permisos, invitaciones, privacidad, invalidación y el flujo de ejecución.

## Archivos

- `src/`: interfaz y estilos, fuentes servidas localmente.
- `server/`: API, autenticación, SQLite y ejecución del solver en Node.
- `shared/`: dominio, datos sintéticos y modelo de asignación compartidos por Node y navegador.
- `src/demo-api.js`: adaptación de demostración con almacenamiento local para GitHub Pages.
- `test/`: pruebas del algoritmo y del flujo de cuentas/proyectos.
- `PLAN_DEL_PROYECTO.md`: acuerdos y propuesta original.
- `DISEÑO.md`: dirección visual aplicada.

Referencias: [React](https://react.dev/), [Vite](https://vite.dev/), [Node SQLite](https://nodejs.org/api/sqlite.html), [GLPK.js](https://github.com/jvail/glpk.js). GLPK.js se distribuye bajo GPL-3.0; conserva sus avisos y revisa esa licencia al redistribuir la aplicación.
