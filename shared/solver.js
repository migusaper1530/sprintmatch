import { affinity, check } from "./domain.js";

export async function solveAssignment(sprint, GLPK) {
  const { tasks, participants, ratings } = sprint;
  check(
    tasks.length && participants.length,
    "Agrega tareas y participantes antes de asignar.",
  );
  const effort = tasks.reduce((n, t) => n + t.effort, 0);
  check(
    effort <= participants.reduce((n, p) => n + p.capacity, 0),
    "El esfuerzo del sprint supera la capacidad del equipo. Reduce el alcance o aumenta la disponibilidad.",
  );
  check(
    tasks.every((t) => participants.some((p) => p.capacity >= t.effort)),
    "Hay una tarea que no cabe en la capacidad de ningún integrante. Divide su alcance o ajusta la disponibilidad.",
  );
  const glpk = await GLPK();
  const vars = [],
    subjectTo = [],
    binaries = [];
  const key = (i, j) => `x_${i}_${j}`;
  participants.forEach((p, i) => {
    const hours = [],
      count = [];
    tasks.forEach((t, j) => {
      const r = ratings[p.userId]?.[t.id];
      check(
        r && r.version === t.version,
        "Faltan evaluaciones vigentes para generar la asignación.",
      );
      const name = key(i, j);
      binaries.push(name);
      vars.push({ name, coef: affinity(r.interest, r.difficulty) });
      hours.push({ name, coef: t.effort });
      count.push({ name, coef: 1 });
    });
    subjectTo.push({
      name: `hours_${i}`,
      vars: hours,
      bnds: { type: glpk.GLP_UP, lb: 0, ub: p.capacity },
    });
    subjectTo.push({
      name: `count_${i}`,
      vars: count,
      bnds: { type: glpk.GLP_UP, lb: 0, ub: p.maxTasks },
    });
  });
  tasks.forEach((t, j) =>
    subjectTo.push({
      name: `task_${j}`,
      vars: participants.map((_, i) => ({ name: key(i, j), coef: 1 })),
      bnds: { type: glpk.GLP_FX, lb: 1, ub: 1 },
    }),
  );
  const model = {
    name: "SprintMatch",
    objective: { direction: glpk.GLP_MAX, name: "affinity", vars },
    subjectTo,
    binaries,
  };
  const options = {
    msglev: glpk.GLP_MSG_OFF,
    presol: true,
    tmlim: 3,
    mipgap: 0,
  };
  const first = (await glpk.solve(model, options)).result;
  check(
    [glpk.GLP_OPT, glpk.GLP_FEAS].includes(first.status),
    first.status === glpk.GLP_NOFEAS
      ? "No existe un reparto que respete todas las capacidades y límites de tareas. Ajusta el sprint e inténtalo de nuevo."
      : "El cálculo alcanzó su límite sin encontrar una distribución. Reduce el sprint o ajusta las capacidades.",
  );
  let result = first,
    balanced = false;
  if (first.status === glpk.GLP_OPT) {
    const optimum = Math.round(first.z);
    model.subjectTo.push({
      name: "preserve_affinity",
      vars,
      bnds: { type: glpk.GLP_FX, lb: optimum, ub: optimum },
    });
    participants.forEach((p, i) =>
      model.subjectTo.push({
        name: `utilization_${i}`,
        vars: [
          ...tasks.map((t, j) => ({
            name: key(i, j),
            coef: t.effort / p.capacity,
          })),
          { name: "peak", coef: -1 },
        ],
        bnds: { type: glpk.GLP_UP, lb: 0, ub: 0 },
      }),
    );
    model.bounds = [{ name: "peak", type: glpk.GLP_DB, lb: 0, ub: 1 }];
    model.objective = {
      direction: glpk.GLP_MIN,
      name: "balance",
      vars: [{ name: "peak", coef: 1 }],
    };
    const second = (await glpk.solve(model, options)).result;
    if ([glpk.GLP_OPT, glpk.GLP_FEAS].includes(second.status)) {
      result = second;
      balanced = second.status === glpk.GLP_OPT;
    }
  }
  const rows = tasks.map((t, j) => {
    const i = participants.findIndex((_, i) => result.vars[key(i, j)] > 0.5);
    check(i >= 0, "El solver no devolvió una asignación completa.");
    const userId = participants[i].userId,
      r = ratings[userId][t.id];
    return {
      taskId: t.id,
      userId,
      effort: t.effort,
      interest: r.interest,
      difficulty: r.difficulty,
      score: affinity(r.interest, r.difficulty),
    };
  });
  for (const p of participants) {
    const selected = rows.filter((r) => r.userId === p.userId);
    check(
      selected.length <= p.maxTasks &&
        selected.reduce((n, r) => n + r.effort, 0) <= p.capacity,
      "La distribución no pasó la validación de capacidad.",
    );
  }
  return {
    rows,
    score: rows.reduce((n, r) => n + r.score, 0),
    optimal: first.status === glpk.GLP_OPT,
    balanced,
    effort,
    generatedAt: new Date().toISOString(),
    method: "Programación entera mixta · GLPK",
    confirmed: false,
  };
}
