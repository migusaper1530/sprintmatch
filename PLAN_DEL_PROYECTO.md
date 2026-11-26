# Plan del proyecto: planificación de sprints con asignación de tareas

Fecha: 26 de noviembre de 2026.

Estado actualizado: primera implementación local de SprintMatch realizada el 26 de noviembre de 2026. La propuesta funcional y visual fue aprobada por el usuario antes de comenzar.

Este documento conserva los acuerdos y la investigación de diseño. El usuario aprobó la propuesta general y autorizó su implementación. Las alternativas históricas marcadas como **Propuesta** deben consultarse junto con el registro de implementación al final y el README, que describen el comportamiento actual.

## 1. Propósito

**Confirmado.** Crear una página web para organizar proyectos de programación, incorporar integrantes, planificar sprints y distribuir sus tareas automáticamente usando un algoritmo de asignación.

La distribución se basará en dos evaluaciones personales de cada tarea: interés y dificultad percibida. Además, deberá considerar el esfuerzo estimado de las tareas y la capacidad de cada participante en el sprint.

El objetivo académico es resolver un problema concreto mediante asignación y poder explicar por qué se obtuvo cada distribución. La afinidad calculada representa preferencias y percepción personal; no certifica habilidades técnicas ni garantiza productividad.

Nombre de trabajo **propuesto**: SprintMatch. El usuario todavía no ha elegido el nombre final.

## 2. Decisiones confirmadas

| Tema | Acuerdo |
| --- | --- |
| Usuarios | Cada persona tendrá una cuenta y podrá crear proyectos de programación. |
| Incorporación | Invitación mediante enlace; la persona debe iniciar sesión para aceptar. |
| Administración | El creador administra su proyecto, integrantes y sprints. Los miembros evalúan y actualizan sus tareas. |
| Organización | Proyecto → sprints → tareas específicas. |
| Tareas | Título, descripción y etiquetas con nombre y color. |
| Encuesta | Cada participante debe calificar todas las tareas del sprint en dificultad e interés. |
| Afinidad | 60 % de interés y 40 % de facilidad percibida. La fórmula debe ser visible y comprensible. |
| Carga de trabajo | Repartir inicialmente por esfuerzo estimado, no solo por cantidad de tareas. |
| Varias tareas | Una persona puede recibir varias tareas, con un límite configurable por integrante y sprint. |
| Respuestas incompletas | No generar asignación hasta que todos terminen. El administrador puede retirar del sprint a quien no participará. |
| Cambios de alcance | Si cambia el alcance o la descripción de una tarea evaluada, se debe volver a evaluar antes de recalcular. |
| Etapa actual | Investigar cinco referencias, definir una propuesta visual y guardar la planificación en Markdown. Implementación posterior. |

El límite de cantidad de tareas y la capacidad de esfuerzo son restricciones diferentes. Se propone conservar ambos: por ejemplo, hasta 4 tareas y hasta 16 horas en un sprint. El usuario confirmó el límite configurable de tareas y posteriormente eligió repartir por esfuerzo.

## 3. Flujo principal

1. Registrarse o iniciar sesión.
2. Crear un proyecto con nombre y descripción.
3. Generar un enlace de invitación e incorporar integrantes.
4. Crear un sprint con nombre, objetivo, fechas y participantes.
5. Registrar tareas, sus descripciones, etiquetas y esfuerzo estimado.
6. Configurar la capacidad y el máximo de tareas de cada participante.
7. Abrir la encuesta del sprint.
8. Cada integrante evalúa todas las tareas y entrega sus respuestas.
9. El administrador comprueba que todas las respuestas estén completas.
10. Generar una propuesta de asignación que respete las capacidades.
11. Revisar resultados y confirmar la distribución.
12. Trabajar sobre un tablero de seguimiento hasta cerrar el sprint.

La revisión antes de confirmar, los ajustes manuales y el cierre formal son propuestas de funcionamiento; el usuario aún no ha aprobado cada detalle de estas interacciones.

## 4. Roles y permisos

### Administrador del proyecto

- Crear y editar su proyecto.
- Generar y revocar invitaciones; gestionar integrantes.
- Crear sprints y tareas; administrar etiquetas del proyecto.
- Elegir participantes y configurar sus límites.
- Abrir y cerrar encuestas; consultar su avance.
- Generar y confirmar la asignación.
- Retirar del sprint a un integrante que no participará.

### Miembro

- Acceder únicamente a los proyectos de los que forma parte.
- Consultar sprints y tareas de esos proyectos.
- Completar sus propias evaluaciones.
- Actualizar el estado de sus tareas asignadas.

**Propuesta.** El administrador también puede participar en un sprint y responder su encuesta. Crear un proyecto no lo incorpora automáticamente como participante de todos los sprints.

## 5. Datos de las tareas y estimaciones

Cada tarea tendrá título, descripción, etiquetas reutilizables por proyecto, sprint y, después de la asignación, una persona responsable.

**Propuesta para la primera versión:**

- Estimar esfuerzo en horas; capacidad por integrante también en horas por sprint.
- Registrar esfuerzo positivo en incrementos de media hora.
- El administrador registra la estimación común de la tarea, acordada con el equipo.
- Usar esa misma estimación para todos los candidatos durante el cálculo inicial.
- Mantener cada tarea indivisible y con un único responsable.
- Estados de trabajo: Pendiente, En progreso, En revisión y Terminada.
- Etiquetas de ejemplo: Frontend, Backend, Base de datos, Pruebas y Documentación.

El esfuerzo común no se obtiene automáticamente de la dificultad personal. Una tarea de 5 horas sigue consumiendo 5 horas de capacidad para cualquier candidato en este primer modelo. Más adelante podría estudiarse una estimación diferente por persona, pero no está incluida todavía.

También podrían usarse puntos de esfuerzo en vez de horas. La unidad y quién aprueba las estimaciones están pendientes de elección.

## 6. Encuesta y afinidad

### Escalas propuestas

| Valor | Dificultad percibida | Interés |
| --- | --- | --- |
| 1 | Muy fácil | Nada de interés |
| 2 | Fácil | Poco interés |
| 3 | Intermedia | Interés medio |
| 4 | Difícil | Bastante interés |
| 5 | Muy difícil | Mucho interés |

La escala 1–5 se propuso en la conversación, pero no recibió una confirmación independiente. Los pesos 60/40 sí están confirmados.

### Normalización propuesta

Para una persona i y una tarea j:

```text
I = interés, de 1 a 5
D = dificultad, de 1 a 5

Interés normalizado = (I - 1) / 4
Facilidad normalizada = (5 - D) / 4

Afinidad = 100 × [0.60 × (I - 1) / 4 + 0.40 × (5 - D) / 4]
```

El resultado está entre 0 y 100. La dificultad se invierte porque una dificultad alta implica una facilidad baja.

Ejemplos ficticios para una misma tarea:

| Persona | Interés | Dificultad | Afinidad |
| --- | --- | --- | --- |
| Ana | 5 | 2 | 90/100 |
| Luis | 3 | 1 | 70/100 |
| Sofía | 4 | 4 | 55/100 |

### Comportamiento propuesto

- No preseleccionar respuestas: cada valoración requiere una decisión explícita.
- Guardar borradores; permitir continuar desde otro dispositivo.
- Mostrar «6 de 9 tareas evaluadas» y los campos pendientes.
- Entregar la encuesta solo cuando todas las respuestas estén completas.
- Mantener privadas las respuestas de otros integrantes durante la evaluación.
- El administrador ve quién terminó, sin necesidad de ver cada respuesta mientras la encuesta sigue abierta.
- Definir antes de implementar quién puede consultar los puntajes individuales después del cierre.
- Explicar que declarar una tarea muy difícil reduce su afinidad; las respuestas deben ser honestas.

### Cambios e invalidación

**Confirmado:** cambiar alcance o descripción exige una nueva evaluación.

**Propuesta:** versionar cada tarea. Conservar las respuestas anteriores como historial y marcar como pendientes las correspondientes a la nueva versión. Cambiar solo el color de una etiqueta no invalida evaluaciones. Cambiar el esfuerzo o las capacidades invalida la propuesta de asignación; un cambio de esfuerzo que refleje un cambio real de alcance también exige reevaluar.

Una nueva tarea obliga a todos los participantes a evaluarla. Agregar participantes exige sus respuestas sobre todas las tareas. No debe reemplazarse silenciosamente una distribución ya confirmada o en ejecución.

## 7. Modelo de asignación por esfuerzo

La asignación debe buscar una buena combinación para todo el equipo; no elegir por separado al candidato con mayor afinidad de cada tarea.

**Propuesta matemática:**

```text
x[i,j] = 1 si la persona i recibe la tarea j; 0 en otro caso.
A[i,j] = afinidad normalizada, entre 0 y 100.
E[j]   = esfuerzo estimado de la tarea j.
C[i]   = capacidad de esfuerzo de la persona i en el sprint.
L[i]   = máximo de tareas que puede recibir la persona i.

Maximizar Σ A[i,j] × x[i,j]

Sujeto a:
  Σ_i x[i,j] = 1                     para cada tarea j
  Σ_j E[j] × x[i,j] ≤ C[i]           para cada persona i
  Σ_j x[i,j] ≤ L[i]                  para cada persona i
  x[i,j] ∈ {0,1}
```

En esta propuesta el esfuerzo limita la carga; no multiplica la afinidad en la función objetivo. Elegir una afinidad ponderada por horas sería otro criterio y debe acordarse antes de cambiarlo.

**Importante para la implementación:** con esfuerzos diferentes y varias tareas por persona, ya no basta el problema clásico de asignación uno a uno. No se debe aplicar el algoritmo húngaro como si las capacidades fueran solo puestos intercambiables. Hace falta un modelo de asignación con tamaños de tarea y límites de capacidad. La documentación oficial de OR-Tools muestra esta variante mediante CP-SAT y MIP: [Assignment with Task Sizes](https://developers.google.com/optimization/assignment/assignment_cp).

Se propone evaluar CP-SAT o programación entera para la implementación posterior. El solver y la tecnología final no están elegidos. Si un cálculo se interrumpe o agota su tiempo, distinguir una solución factible de una óptima demostrada.

### Casos que debe explicar la interfaz

- Respuestas incompletas: indicar integrantes y tareas pendientes.
- Esfuerzo total superior a la capacidad del equipo: solicitar reducir alcance o aumentar capacidad.
- Una tarea no cabe en la capacidad de ninguna persona: sugerir dividirla o ajustar capacidades.
- La capacidad total alcanza, pero no existe una combinación factible: explicar que tareas indivisibles y límites individuales pueden impedir el reparto.
- Ninguna tarea puede quedar duplicada ni desaparecer de la distribución.
- No exceder capacidades para forzar una solución.
- **Propuesta de desempate:** entre soluciones con la misma afinidad óptima, preferir menor desequilibrio de utilización de capacidad; mantener un orden estable si persiste el empate. El criterio exacto está pendiente.
- El equilibrio no exige el mismo número de tareas ni las mismas horas si las capacidades de las personas son diferentes.

## 8. Investigación de cinco referencias de diseño

Consulta: 26 de noviembre de 2026. Se usaron páginas oficiales, documentación y ejemplos públicos de interfaz. No se crearon cuentas ni se verificaron todas las funciones dentro de sesiones autenticadas. Los patrones recomendados son una propuesta propia; no se plantea copiar marcas, ilustraciones o interfaces completas. La disponibilidad comercial de funciones no es relevante para usar sus patrones como inspiración.

### 8.1 Linear: foco y consistencia

Referencia: [Renovación de interfaz de Linear](https://linear.app/changelog/2026-03-12-ui-refresh).

Linear documenta encabezados y controles consistentes, iconos revisados y una navegación lateral con menos protagonismo que el contenido. Sus [conceptos](https://linear.app/docs/conceptual-model) distinguen tareas, proyectos y ciclos.

**Aplicación propuesta:** encabezado estable, tareas en filas compactas y detalle de tarea en un panel lateral. Mantener visible el proyecto y el sprint al abrir una tarea. Evitar trasladar toda su densidad o sus funciones avanzadas a un equipo universitario.

### 8.2 Jira: planificación explícita de sprints

Referencias: [Tableros Scrum de Jira](https://www.atlassian.com/software/jira/features/scrum-boards) y [Habilitar sprints](https://support.atlassian.com/jira-software-cloud/docs/enable-sprints/).

Jira relaciona el tablero con el trabajo del equipo y organiza la planificación de sprints desde el backlog.

**Aplicación propuesta:** separar la preparación del sprint del trabajo en ejecución. Mostrar objetivo, fechas, participantes y estado del sprint antes de sus tareas. Tomar esa estructura, con menos opciones de configuración para la primera versión.

### 8.3 Trello: tarjetas fáciles de interpretar

Referencias: [Recorrido de Trello](https://trello.com/tour) y [Etiquetas de tarjetas](https://support.atlassian.com/trello/docs/adding-labels-to-cards/).

Trello presenta trabajo mediante tableros y tarjetas. Sus etiquetas pueden tener nombre y color; una tarjeta admite varias etiquetas.

**Aplicación propuesta:** tablero de cuatro estados, tarjetas con título, etiquetas, esfuerzo y responsable. Mostrar siempre el nombre de cada etiqueta, además de su color. Llevar la descripción extensa al detalle de tarea.

### 8.4 Asana: esfuerzo y capacidad visibles

Referencia: [Gestión de carga de trabajo de Asana](https://asana.com/features/resource-management/workload).

Asana permite representar carga por cantidad, horas o puntos y visualizar la capacidad por persona con barras y detalle de tareas.

**Aplicación propuesta:** en el resultado de asignación, mostrar una fila por persona con «12 h asignadas / 16 h disponibles» y sus tareas. Utilizar esta vista para revisar la distribución, sin añadir un calendario complejo en la primera versión.

### 8.5 Plane: navegación por contexto

Referencias: [Diseño de navegación de Plane](https://plane.so/blog/introducing-plane-navigation-2) y [Guía inicial](https://docs.plane.so/introduction/quickstart).

Plane explica la separación entre navegación global y funciones del proyecto, situando estas últimas en pestañas dentro del proyecto. Su guía relaciona tareas, estimaciones y ciclos.

**Aplicación propuesta:** barra lateral corta para navegación general y pestañas dentro del sprint. Esto evita repetir listas extensas de funciones debajo de cada proyecto.

### Síntesis de las referencias

| Referencia | Qué aporta | Dónde usarlo |
| --- | --- | --- |
| Linear | Jerarquía y controles consistentes | Listas y detalle de tareas |
| Jira | Contexto y planificación del sprint | Preparación del sprint |
| Trello | Tarjetas y etiquetas comprensibles | Tablero de ejecución |
| Asana | Lectura de esfuerzo y capacidad | Revisión de asignación |
| Plane | Separación de navegación global y local | Estructura general |

## 9. Propuesta de identidad visual

**Propuesta pendiente de aprobación.** Una herramienta de trabajo clara, en español, pensada para equipos de programación universitarios. Base visual de Linear y Plane, tarjetas sencillas como Trello y una pantalla propia para encuesta y asignación.

### Paleta base

| Uso | Color |
| --- | --- |
| Fondo general | `#F6F8FB` |
| Superficies y paneles | `#FFFFFF` |
| Texto principal | `#18243A` |
| Bordes y separadores | `#DCE3EE` |
| Acción principal y selección | `#2459D3` |
| Confirmación y capacidad disponible | `#117D75` |

Para advertencias y errores se añadirán colores semánticos con iconos y texto. Los colores de etiquetas serán independientes de los colores de estado. Verificar contraste antes de aprobar los tonos finales, especialmente texto sobre etiquetas.

### Tipografía y componentes

- IBM Plex Sans como familia principal: adecuada para una herramienta técnica, con lectura clara y personalidad sobria.
- Títulos de página de 28–32 px, subtítulos de 20–24 px y cuerpo de 15–16 px.
- Alineación izquierda para títulos, formularios y descripciones; números alineados para comparar capacidades.
- Espaciado basado en 4 y 8 px; bordes de 6–10 px según componente; sombras reservadas para elementos superpuestos.
- Superficies tranquilas, sin degradados decorativos ni una cuadrícula de indicadores que desplace el trabajo real.
- Iconos acompañados de texto en las acciones principales.
- Botones con verbos concretos: «Crear sprint», «Abrir encuesta», «Generar asignación», «Confirmar distribución».
- Animación breve para abrir paneles y confirmar acciones; respetar reducción de movimiento.

### Elemento distintivo

La pantalla protagonista será **Asignación**, con la distribución propuesta a la izquierda y la carga del equipo a la derecha. Cada elección podrá abrir su explicación de interés, dificultad y afinidad. Es el rasgo propio de esta aplicación y la evidencia visible del algoritmo para la exposición académica.

No mostrar porcentajes como «probabilidad de éxito». Una afinidad de 90/100 es una puntuación del modelo.

## 10. Arquitectura de pantallas propuesta

| Pantalla | Contenido y acción principal |
| --- | --- |
| Registro / inicio de sesión | Crear cuenta y acceder. Método de autenticación pendiente. |
| Mis proyectos | Proyectos propios y compartidos; «Crear proyecto». |
| Proyecto | Nombre, descripción, sprints e integrantes; «Crear sprint» e «Invitar». |
| Sprint / Tareas | Objetivo, fechas, tareas, esfuerzo y participantes; «Añadir tarea». |
| Sprint / Encuesta | Valoración individual y avance; «Entregar respuestas». |
| Sprint / Asignación | Preparación, propuesta, explicación y capacidad; «Generar asignación» o «Confirmar distribución». |
| Sprint / Tablero | Pendiente, En progreso, En revisión y Terminada. |
| Equipo | Participantes, avance de respuestas y configuración de límites por sprint. |
| Mis tareas | Tareas asignadas al usuario en sus proyectos. |

### Navegación y estados

- Barra lateral global: Mis proyectos y Mis tareas; lista corta de proyectos recientes.
- Dentro del proyecto: Sprints, Equipo y Ajustes.
- Dentro de un sprint: Tareas, Encuesta, Asignación y Tablero.
- El título y la ruta de navegación mantienen visible «Proyecto / Sprint».
- Ciclo propuesto del sprint: Preparación → Encuesta → Revisión de asignación → En curso → Cerrado.
- Los estados del sprint son distintos de los estados de cada tarea.
- Una acción principal depende de la fase: preparar, responder, generar, confirmar o trabajar.
- Una acción bloqueada debe explicar qué falta; por ejemplo, «Faltan las respuestas de 2 integrantes».

### Esquema de escritorio: asignación

```text
┌───────────────────┬──────────────────────────────────────────────────────┐
│ SprintMatch       │ Biblioteca / Sprint 1                               │
│                   │ Autenticación y registro                            │
│ Mis proyectos     │ Tareas   Encuesta   Asignación   Tablero             │
│ Mis tareas        ├──────────────────────────────────────────────────────┤
│                   │ Propuesta de asignación          Confirmar          │
│ Proyectos         │ Encuestas completas · Afinidad 60 % / 40 %          │
│ Biblioteca        ├──────────────────────────────┬───────────────────────┤
│                   │ Tarea         Persona   h    │ Carga del equipo      │
│                   │ Registro API  Ana       8    │ Ana     8 / 8 h       │
│                   │ Login web     Luis      5    │ Luis    8 / 8 h       │
│                   │ Pruebas login Luis      3    │ Sofía   4 / 8 h       │
│                   │ Documentación Sofía     4    │                       │
│                   │                              │ Total: 20 / 24 h      │
│                   │ Ver explicación por tarea    │ Revisar capacidades   │
└───────────────────┴──────────────────────────────┴───────────────────────┘
```

Los nombres y datos del esquema son ficticios; no representan una solución calculada sobre respuestas reales.

### Esquema de encuesta

```text
Sprint 1 / Tu evaluación                       3 de 8 tareas evaluadas

Registro de usuarios                         Backend      5 h estimadas
Descripción y alcance de la tarea...

¿Qué tan complicada te resulta?
Muy fácil      [1] [2] [3] [4] [5]       Muy difícil

¿Qué tanto te interesa?
Nada           [1] [2] [3] [4] [5]       Mucho

Anterior                    Guardado          Siguiente tarea
```

En escritorio habrá un índice de tareas y un panel de evaluación. En móvil se verá una tarea a la vez con progreso y navegación clara. Los controles de valoración usarán botones numerados y texto; no estrellas, porque no es una reseña de calidad.

### Adaptación y accesibilidad

- Escritorio: navegación lateral y dos áreas para revisar distribución/carga.
- Tableta: navegación colapsable y panel de detalle superpuesto.
- Móvil: formularios de una columna y vista de tareas en lista; tablero opcional por columnas.
- Controles cómodos para tocar, objetivo mínimo de 44 px en acciones táctiles.
- Navegación por teclado y foco visible.
- Etiquetas con nombre además de color; estados con texto e icono.
- Cambiar el estado mediante menú o selector, además de arrastrar tarjetas.
- Comunicar carga, errores y guardado a tecnologías de asistencia.

## 11. Alcance inicial y funciones posteriores

### Primera versión propuesta

- Cuentas y acceso real compartido entre dispositivos.
- Proyectos, invitaciones por enlace e integrantes.
- Sprints y selección de participantes.
- Tareas, descripciones, etiquetas y estimación.
- Capacidades y límites por integrante y sprint.
- Encuesta obligatoria con dos valoraciones por tarea.
- Cálculo de afinidad 60/40 y asignación con restricciones.
- Revisión de distribución y explicación de resultados.
- Tablero y actualización de tareas propias.
- Persistencia e historial mínimo de versiones y asignaciones.

### Mejoras posteriores propuestas

Comentarios, archivos adjuntos, notificaciones por correo, integración con GitHub, subtareas, dependencias, calendario avanzado y comparación de estimación contra tiempo real. Ninguna está comprometida para la primera versión.

## 12. Orientación técnica para la implementación posterior

Estas son necesidades, no una selección final de tecnologías:

- Frontend web adaptable con rutas por proyecto y sprint.
- Autenticación y base de datos compartida: no basta guardar todo en el navegador.
- Verificación de pertenencia y permisos en el servidor.
- Enlaces de invitación no predecibles, con caducidad y revocación propuestas; aceptar requiere iniciar sesión y no da permisos de administrador.
- Solver ejecutado en un entorno compatible con el modelo de esfuerzo y capacidades.
- Mantener versiones de tareas, respuestas y ejecuciones del algoritmo.
- Confirmar una asignación de forma atómica; rechazar propuestas si cambiaron tareas, respuestas, participantes o capacidades después del cálculo.
- Conservar quién generó y confirmó cada distribución y qué parámetros se utilizaron.
- Si se habilitan ajustes manuales, volver a validar capacidades y marcarlos como cambios del administrador, no como salida original del algoritmo.
- Mostrar resultados solo a integrantes autorizados.
- GitHub Pages puede alojar un frontend estático, pero las cuentas, datos compartidos y el solver requerirán servicios adicionales. No se presupone que el proyecto completo pueda ejecutarse solamente allí.

Entidades orientativas: Usuario, Proyecto, Membresía, Invitación, Sprint, ParticipanteDeSprint, Etiqueta, Tarea, VersiónDeTarea, Evaluación, EjecuciónDeAsignación y Asignación.

## 13. Criterios para verificar la primera versión

1. Una invitación aceptada por un usuario autenticado lo incorpora una sola vez al proyecto correcto.
2. Un usuario ajeno no puede leer ni modificar el proyecto.
3. Cada participante debe evaluar todas las tareas vigentes para habilitar el cálculo.
4. Un cambio de alcance obliga a reevaluar la nueva versión y bloquea resultados obsoletos.
5. La fórmula de afinidad produce 90, 70 y 55 en los ejemplos de este documento.
6. Cada tarea recibe exactamente un responsable, sin superar esfuerzo ni cantidad permitidos.
7. Un caso sin distribución factible muestra una explicación y no guarda un reparto inválido.
8. El resultado distingue propuesta, distribución confirmada y cambios manuales.
9. Un miembro puede actualizar sus tareas, sin adquirir permisos administrativos.
10. La encuesta y el cambio de estado funcionan en móvil y con teclado.

## 14. Decisiones pendientes

- Aprobar o ajustar la dirección visual propuesta y el nombre.
- Elegir horas o puntos para expresar el esfuerzo; se recomiendan horas para la primera demostración.
- Definir quién determina y aprueba esfuerzo, capacidades y máximo de tareas.
- Confirmar escala de evaluación 1–5.
- Definir privacidad de respuestas y explicaciones después del cierre.
- Aprobar revisión, confirmación y ajustes manuales del reparto.
- Definir el desempate y qué significa equilibrio además de respetar capacidad.
- Indicar tamaños habituales y máximos esperados de equipos y sprints.
- Elegir registro/autenticación, tecnologías, alojamiento y presupuesto disponible.
- Definir qué ocurre al retirar integrantes con tareas en ejecución y cómo se reabre una planificación.

## 15. Siguiente paso propuesto

Revisar las cinco referencias y esta dirección visual. Después, diseñar las pantallas de Proyecto, Sprint, Encuesta y Asignación con datos ficticios coherentes. Aún no implementar autenticación, base de datos ni solver hasta que se solicite avanzar a implementación.


## 16. Registro de la primera implementación

El usuario aprobó la propuesta visual e indicó utilizar la skill frontend-design para desarrollar la aplicación.

Implementado en esta carpeta:

- React con Vite y fuentes IBM Plex Sans locales; servidor Node.js 24 y SQLite persistente.
- Cuentas con correo/contraseña, sesión y proyectos privados según pertenencia.
- Invitaciones mediante enlaces autenticados, con siete días de vigencia y revocación.
- Proyectos, integrantes, sprints, tareas, descripciones y etiquetas de nombre/color.
- Esfuerzo y capacidad en horas, en incrementos de media hora, y máximo de tareas por integrante.
- Encuesta 1–5 sin selección inicial, guardado por tarea y entrega obligatoria completa.
- Respuestas individuales privadas. Tras calcular, el administrador y la persona asignada pueden consultar el interés/dificultad de esa combinación; los demás integrantes ven su afinidad agregada.
- Invalidación de respuestas al cambiar el alcance de una tarea y de propuestas al cambiar entradas del cálculo.
- Asignación con GLPK, mediante programación entera mixta, que maximiza afinidad total 60/40 y respeta las dos capacidades. Desempate por mínima mayor utilización de capacidad.
- Propuesta revisable, confirmación y tablero de cuatro estados con selector accesible.
- Actualización periódica del estado compartido y conservación de la navegación al recargar.
- Proyecto de demostración aislado y cuentas nuevas sin datos ficticios.
- Pruebas automáticas del solver, flujo de cuentas/proyectos y persistencia; revisión visual en escritorio y móvil.

Las horas, el nombre SprintMatch, la escala 1–5 y esta política de privacidad son los criterios aplicados a partir de la propuesta aprobada. No se implementaron ajustes manuales del reparto, comentarios, adjuntos, integración GitHub, correo de recuperación ni planificación entre proyectos simultáneos. No se publicó en Internet. Consulta README.md para ejecutar desde VS Code y para los límites de esta versión.


## 17. Demostración pública para presentación

Se añadió una compilación para GitHub Pages con datos sintéticos y almacenamiento por navegador. Comparte el dominio y el modelo GLPK con la versión Node, pero no utiliza autenticación ni invitaciones compartidas. Permite simular integrantes, añadir miembros ficticios, preparar sprints, completar encuestas, generar y confirmar asignaciones y actualizar el tablero. La versión con servidor y SQLite sigue disponible. Consulta README.md para el recorrido y los comandos de ambas ediciones.
