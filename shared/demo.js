import { id, newProject, newSprint } from "./domain.js";

export function demoProject(user) {
  const p = newProject(
    user,
    "Biblioteca digital",
    "Una plataforma para encontrar, reservar y compartir libros en nuestra universidad.",
  );
  p.key = "BIB";
  p.demo = true;
  p.members.push(
    ...[
      ["Valentina Rojas", "valentina"],
      ["Diego Mendoza", "diego"],
      ["Camila Torres", "camila"],
    ].map(([name, key]) => ({
      userId: id(),
      name,
      email: `${key}@ejemplo.local`,
      role: "member",
      demo: true,
    })),
  );
  const today = new Date();
  const end = new Date(today);
  end.setDate(today.getDate() + 14);
  const s = newSprint(
    "Autenticación y perfiles",
    "Construir una entrada segura y sencilla para nuestros lectores.",
    today.toISOString().slice(0, 10),
    end.toISOString().slice(0, 10),
    p.members,
  );
  s.participants.forEach((m, i) => {
    m.capacity = [16, 14, 12, 14][i];
  });
  const tasks = [
    [
      "Diseñar el flujo de registro",
      "Diseñar los formularios de registro y los estados de validación. Incluir la versión móvil y los criterios de accesibilidad.",
      6,
      0,
    ],
    [
      "Crear la API de autenticación",
      "Implementar registro, inicio y cierre de sesión. Guardar contraseñas con hash y validar las entradas.",
      8,
      1,
    ],
    [
      "Modelar usuarios y permisos",
      "Definir las tablas de usuarios y roles. Preparar migraciones y restricciones de integridad.",
      5,
      2,
    ],
    [
      "Construir la pantalla de acceso",
      "Maquetar el inicio de sesión con validaciones y mensajes de error claros.",
      6,
      0,
    ],
    [
      "Escribir pruebas de sesión",
      "Cubrir acceso correcto, contraseña incorrecta, sesión vencida y cierre de sesión.",
      4,
      3,
    ],
    [
      "Implementar el perfil del lector",
      "Permitir consultar y editar nombre, carrera y preferencias de lectura.",
      5,
      1,
    ],
    [
      "Documentar los endpoints",
      "Escribir ejemplos de solicitudes y respuestas y los códigos de error de autenticación.",
      4,
      4,
    ],
    [
      "Revisar accesibilidad del registro",
      "Verificar navegación por teclado, contraste y lectura de mensajes con tecnologías de asistencia.",
      4,
      3,
    ],
  ];
  s.tasks = tasks.map(([title, description, effort, label], i) => ({
    id: id(),
    code: `${p.key}-${21 + i}`,
    title,
    description,
    effort,
    labelIds: [p.labels[label].id],
    version: 1,
    status: "pending",
    assigneeId: null,
  }));
  p.members.forEach((m, i) => {
    s.ratings[m.userId] = Object.fromEntries(
      s.tasks.map((t, j) => [
        t.id,
        {
          interest: i === [0, 1, 2, 0, 3, 1, 2, 3][j] ? 5 : 2 + ((i + j) % 3),
          difficulty:
            i === [0, 1, 2, 0, 3, 1, 2, 3][j] ? 2 : 2 + ((i * 2 + j) % 4),
          version: 1,
        },
      ]),
    );
    s.submitted[m.userId] = true;
  });
  s.status = "voting";
  p.sprints.push(s);
  return p;
}
