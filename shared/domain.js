export const id = () => globalThis.crypto.randomUUID();
export class AppError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
export const check = (condition, message, status = 400) => {
  if (!condition) throw new AppError(message, status);
};
export function text(value, name, max = 200) {
  check(
    typeof value === "string" &&
      value.trim().length > 0 &&
      value.trim().length <= max,
    `${name}: escribe entre 1 y ${max} caracteres.`,
  );
  return value.trim();
}
export function hours(value, name = "Esfuerzo") {
  check(
    typeof value === "number" &&
      Number.isFinite(value) &&
      value > 0 &&
      value <= 500 &&
      Number.isInteger(value * 2),
    `${name}: usa entre 0.5 y 500 horas, en incrementos de media hora.`,
  );
  return value;
}
export function affinity(interest, difficulty) {
  return 15 * (interest - 1) + 10 * (5 - difficulty);
}
export function complete(s, userId) {
  return (
    s.tasks.length > 0 &&
    s.tasks.every((t) => {
      const r = s.ratings[userId]?.[t.id];
      return (
        r &&
        r.version === t.version &&
        [r.interest, r.difficulty].every(
          (n) => Number.isInteger(n) && n >= 1 && n <= 5,
        )
      );
    })
  );
}
export function invalidate(s) {
  s.assignment = null;
  if (s.status === "review") s.status = "voting";
}
export function newSprint(name, objective, startDate, endDate, members) {
  check(
    !startDate || /^\d{4}-\d{2}-\d{2}$/.test(startDate),
    "Fecha de inicio inválida.",
  );
  check(
    !endDate || /^\d{4}-\d{2}-\d{2}$/.test(endDate),
    "Fecha de fin inválida.",
  );
  check(
    !startDate || !endDate || startDate <= endDate,
    "La fecha de fin debe ser posterior al inicio.",
  );
  return {
    id: id(),
    name: text(name, "Nombre del sprint"),
    objective: text(objective, "Objetivo", 2000),
    startDate: startDate || "",
    endDate: endDate || "",
    status: "draft",
    participants: members.map((m) => ({
      userId: m.userId,
      capacity: 16,
      maxTasks: 4,
    })),
    tasks: [],
    ratings: {},
    submitted: {},
    assignment: null,
    history: [],
  };
}
export function newProject(user, name, description) {
  const key =
    name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z]/g, "")
      .slice(0, 3)
      .toUpperCase() || "PRY";
  return {
    id: id(),
    name: text(name, "Nombre"),
    description:
      typeof description === "string" ? description.slice(0, 4000) : "",
    key,
    ownerId: user.id,
    createdAt: new Date().toISOString(),
    members: [
      { userId: user.id, name: user.name, email: user.email, role: "admin" },
    ],
    labels: [
      ["Frontend", "#6D50C4"],
      ["Backend", "#2459D3"],
      ["Base de datos", "#117D75"],
      ["Pruebas", "#AF6809"],
      ["Documentación", "#596779"],
    ].map(([name, color]) => ({ id: id(), name, color })),
    sprints: [],
  };
}
export function visibleProject(project, user) {
  const p = structuredClone(project);
  const admin = p.ownerId === user.id;
  for (const s of p.sprints) {
    s.progress = s.participants.map((m) => ({
      userId: m.userId,
      answered: s.tasks.filter(
        (t) => s.ratings[m.userId]?.[t.id]?.version === t.version,
      ).length,
      submitted: !!s.submitted[m.userId] && complete(s, m.userId),
    }));
    // Raw responses always remain private. Results only reveal the confirmed/proposed assignee's own score.
    s.ratings = { [user.id]: s.ratings[user.id] || {} };
    s.submitted = { [user.id]: !!s.submitted[user.id] };
    if (!admin && s.assignment)
      s.assignment.rows = s.assignment.rows.map((r) => ({
        ...r,
        interest: r.userId === user.id ? r.interest : undefined,
        difficulty: r.userId === user.id ? r.difficulty : undefined,
      }));
    delete s.history;
  }
  return p;
}
