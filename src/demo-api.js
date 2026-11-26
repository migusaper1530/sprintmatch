import {
  check, complete, hours, id, invalidate, newProject, newSprint, text,
  visibleProject,
} from "../shared/domain.js";
import { demoProject } from "../shared/demo.js";
import { solveAssignment } from "../shared/solver.js";

const STORAGE_KEY = "sprintmatch.pages.demo.v1";
const signature = (s) => JSON.stringify({
  tasks: s.tasks.map((t) => [t.id, t.version, t.effort]),
  participants: s.participants, ratings: s.ratings, submitted: s.submitted,
});
function initialState() {
  const user = { id: id(), name: "Alex Rivera", email: "alex@ejemplo.local", demo: true };
  return { version: 1, signedIn: true, userId: user.id, projects: [demoProject(user)] };
}
async function solveInBrowser(sprint) {
  const { default: GLPK } = await import("glpk.js");
  let engine, timeout, expired = false;
  try {
    return await Promise.race([
      (async () => {
        engine = await GLPK();
        if (expired) { engine.terminate(); throw new Error("El cálculo excedió el tiempo disponible."); }
        return solveAssignment(sprint, () => engine);
      })(),
      new Promise((_, reject) => {
        timeout = setTimeout(() => {
          expired = true;
          reject(new Error("El cálculo excedió diez segundos. Ajusta el sprint y vuelve a intentarlo."));
        }, 10000);
      }),
    ]);
  } finally {
    clearTimeout(timeout);
    engine?.terminate();
  }
}

// API local de la demostración. No autentica usuarios ni comparte datos por red.
export function createDemoApi({ storage, solve = solveInBrowser } = {}) {
  let state;
  try {
    const saved = JSON.parse(storage?.getItem(STORAGE_KEY) || "null");
    if (saved?.version === 1 && saved.projects?.length) state = saved;
  } catch {}
  state ||= initialState();
  const currentUser = (data) => {
    const m = data.projects.flatMap((p) => p.members).find((m) => m.userId === data.userId);
    check(m, "Reinicia la demostración para recuperar el equipo de ejemplo.");
    return { id: m.userId, name: m.name, email: m.email, demo: true };
  };
  const save = (data) => {
    try { storage?.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {
      throw new Error("No se pudieron guardar los cambios. Habilita el almacenamiento del navegador o libera espacio.");
    }
    state = data;
  };
  let queue = Promise.resolve();
  return (path, body) => {
    const result = queue.then(async () => {
      const data = structuredClone(state);
      if (path === "/auth/me") return { user: data.signedIn ? currentUser(data) : null };
      if (path === "/auth/demo") {
        data.signedIn = true; save(data); return { user: currentUser(data) };
      }
      if (path === "/auth/logout") {
        data.signedIn = false; save(data); return { ok: true };
      }
      if (path === "/demo/reset") {
        const next = initialState(); save(next); return { user: currentUser(next) };
      }
      check(data.signedIn, "Abre la demostración para continuar.");
      const user = currentUser(data);
      if (path === "/demo/persona") {
        check(data.projects.some((p) => p.members.some((m) => m.userId === body.userId)), "Integrante desconocido.");
        data.userId = body.userId; save(data); return { user: currentUser(data) };
      }
      if (path === "/projects" && body === undefined) return {
        projects: data.projects.filter((p) => p.members.some((m) => m.userId === user.id)).map((p) => visibleProject(p, user)),
      };
      if (path === "/projects") {
        const project = newProject(user, body.name, body.description);
        project.demo = true; data.projects.push(project); save(data);
        return { project: visibleProject(project, user) };
      }
      const match = path.match(/^\/projects\/([^/]+)\/actions$/);
      check(match, "Esta función requiere el servidor de la versión completa.");
      const p = data.projects.find((p) => p.id === match[1]);
      check(p && p.members.some((m) => m.userId === user.id), "Proyecto no encontrado.");
      const b = body, admin = p.ownerId === user.id;
      check(admin || ["rate", "submit", "taskStatus"].includes(b.type), "Solo el administrador puede realizar esta acción.");
      let s = p.sprints.find((s) => s.id === b.sprintId);
      const needSprint = () => check(s, "Selecciona un sprint.");
      const editable = () => {
        needSprint();
        check(["draft", "voting", "review"].includes(s.status), "Este sprint ya está en ejecución o cerrado.");
      };
      switch (b.type) {
        case "addDemoMember": {
          check(p.members.length < 25, "El proyecto admite hasta 25 integrantes.");
          p.members.push({ userId: id(), name: text(b.name, "Nombre", 80), email: `integrante-${id().slice(0, 8)}@ejemplo.local`, role: "member", demo: true });
          break;
        }
        case "syntheticRatings":
          editable();
          check(s.status === "voting", "Abre la encuesta antes de generar respuestas sintéticas.");
          check(s.tasks.length && s.participants.length, "Agrega tareas y participantes.");
          s.participants.forEach((m, i) => {
            s.ratings[m.userId] = Object.fromEntries(s.tasks.map((t, j) => [t.id, {
              interest: 1 + ((i * 3 + j * 2) % 5), difficulty: 1 + ((i + j * 3) % 5), version: t.version,
            }]));
            s.submitted[m.userId] = true;
          });
          invalidate(s); break;
        case "createSprint":
          check(p.sprints.length < 50, "Este proyecto admite hasta 50 sprints.");
          s = newSprint(b.name, b.objective, b.startDate, b.endDate, p.members); p.sprints.push(s); break;
        case "label": {
          const name = text(b.name, "Etiqueta", 30);
          check(/^#[a-fA-F0-9]{6}$/.test(b.color), "Elige un color válido.");
          check(p.labels.length < 30 && !p.labels.some((l) => l.name.toLowerCase() === name.toLowerCase()), "La etiqueta ya existe o se alcanzó el límite de 30.");
          p.labels.push({ id: id(), name, color: b.color }); break;
        }
        case "saveTask": {
          editable();
          const title = text(b.title, "Título", 200), description = text(b.description, "Descripción", 10000), effort = hours(b.effort);
          check(Array.isArray(b.labelIds) && b.labelIds.every((l) => p.labels.some((x) => x.id === l)), "Hay etiquetas no válidas.");
          const task = s.tasks.find((t) => t.id === b.taskId);
          if (b.taskId) check(task, "Tarea no encontrada.");
          if (task) {
            const changed = title !== task.title || description !== task.description || effort !== task.effort;
            Object.assign(task, { title, description, effort, labelIds: [...new Set(b.labelIds)] });
            if (changed) { task.version++; s.submitted = {}; invalidate(s); }
          } else {
            check(s.tasks.length < 100, "Este sprint admite hasta 100 tareas.");
            const next = 1 + p.sprints.flatMap((x) => x.tasks).reduce((max, t) => Math.max(max, Number(t.code.split("-").at(-1)) || 0), 0);
            s.tasks.push({ id: id(), code: `${p.key}-${next}`, title, description, effort, labelIds: [...new Set(b.labelIds)], version: 1, assigneeId: null, status: "pending" });
            s.submitted = {}; invalidate(s);
          }
          break;
        }
        case "deleteTask":
          editable(); check(s.tasks.some((t) => t.id === b.taskId), "Tarea no encontrada.");
          s.tasks = s.tasks.filter((t) => t.id !== b.taskId); s.submitted = {}; invalidate(s); break;
        case "participants": {
          editable();
          check(Array.isArray(b.participants) && b.participants.length > 0 && b.participants.length <= 25, "Selecciona entre 1 y 25 participantes.");
          const seen = new Set(), previous = new Set(s.participants.map((m) => m.userId));
          s.participants = b.participants.map((m) => {
            check(p.members.some((u) => u.userId === m.userId) && !seen.has(m.userId), "Participante inválido o repetido."); seen.add(m.userId);
            check(Number.isInteger(m.maxTasks) && m.maxTasks >= 1 && m.maxTasks <= 100, "Usa un máximo entre 1 y 100 tareas.");
            return { userId: m.userId, capacity: hours(m.capacity, "Capacidad"), maxTasks: m.maxTasks };
          });
          s.ratings = Object.fromEntries(Object.entries(s.ratings).filter(([uid]) => seen.has(uid)));
          s.submitted = Object.fromEntries(Object.entries(s.submitted).filter(([uid]) => seen.has(uid) && previous.has(uid)));
          invalidate(s); break;
        }
        case "openPoll":
          needSprint(); check(s.status === "draft" && s.tasks.length && s.participants.length, "Prepara tareas y participantes antes de abrir la encuesta."); s.status = "voting"; break;
        case "reopen":
          needSprint(); check(["voting", "review"].includes(s.status), "Solo puedes volver a preparar un sprint sin iniciar."); invalidate(s); s.status = "draft"; break;
        case "rate": {
          needSprint(); check(s.status === "voting", "La encuesta no está abierta.");
          check(s.participants.some((m) => m.userId === user.id), "No participas en este sprint.");
          const t = s.tasks.find((t) => t.id === b.taskId); check(t, "Tarea no encontrada.");
          check(b.version === t.version, "La tarea cambió. Evalúa su versión actual.");
          check([b.interest, b.difficulty].every((n) => Number.isInteger(n) && n >= 1 && n <= 5), "Califica interés y dificultad entre 1 y 5.");
          s.ratings[user.id] ||= {}; s.ratings[user.id][t.id] = { interest: b.interest, difficulty: b.difficulty, version: t.version };
          s.submitted[user.id] = false; invalidate(s); break;
        }
        case "submit":
          needSprint(); check(s.status === "voting" && s.participants.some((m) => m.userId === user.id) && complete(s, user.id), "Evalúa todas las tareas antes de entregar."); s.submitted[user.id] = true; break;
        case "generate": {
          needSprint(); check(["voting", "review"].includes(s.status), "Abre y completa la encuesta antes de asignar.");
          check(s.participants.length && s.participants.every((m) => s.submitted[m.userId] && complete(s, m.userId)), "Faltan participantes por entregar todas sus respuestas.");
          s.assignment = { ...await solve(s), fingerprint: signature(s), generatedBy: user.id }; s.status = "review"; break;
        }
        case "confirm":
          needSprint(); check(s.status === "review" && s.assignment && s.assignment.fingerprint === signature(s), "La propuesta ya no está vigente. Vuelve a calcular.");
          s.tasks.forEach((t) => { t.assigneeId = s.assignment.rows.find((r) => r.taskId === t.id).userId; t.status = "pending"; });
          Object.assign(s.assignment, { confirmed: true, confirmedBy: user.id, confirmedAt: new Date().toISOString() });
          s.history.push(structuredClone(s.assignment)); s.status = "active"; break;
        case "taskStatus": {
          needSprint(); check(s.status === "active", "El sprint debe estar en curso."); const t = s.tasks.find((t) => t.id === b.taskId); check(t, "Tarea no encontrada.");
          check(admin || t.assigneeId === user.id, "Solo puedes actualizar tus tareas.");
          check(["pending", "progress", "review", "done"].includes(b.status), "Estado no válido."); t.status = b.status; break;
        }
        case "close":
          needSprint(); check(s.status === "active" && s.tasks.every((t) => t.status === "done"), "Termina todas las tareas antes de cerrar el sprint."); s.status = "closed"; break;
        default: throw new Error("Las invitaciones entre computadoras requieren la versión con servidor. En esta demo puedes añadir integrantes sintéticos.");
      }
      save(data); return { project: visibleProject(p, user), sprintId: s?.id };
    });
    queue = result.catch(() => {});
    return result;
  };
}
