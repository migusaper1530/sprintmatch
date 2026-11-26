import test from "node:test";
import assert from "node:assert/strict";
import { solveAssignment } from "../server/solver.js";
import { affinity } from "../server/domain.js";

function fixture(
  efforts,
  capacities,
  scores,
  limits = capacities.map(() => 10),
) {
  return {
    tasks: efforts.map((effort, j) => ({ id: `t${j}`, effort, version: 1 })),
    participants: capacities.map((capacity, i) => ({
      userId: `u${i}`,
      capacity,
      maxTasks: limits[i],
    })),
    ratings: Object.fromEntries(
      capacities.map((_, i) => [
        `u${i}`,
        Object.fromEntries(
          efforts.map((_, j) => [
            `t${j}`,
            {
              interest: scores[i][j][0],
              difficulty: scores[i][j][1],
              version: 1,
            },
          ]),
        ),
      ]),
    ),
  };
}
test("la fórmula normaliza interés y dificultad con pesos 60/40", () => {
  assert.equal(affinity(5, 2), 90);
  assert.equal(affinity(3, 1), 70);
  assert.equal(affinity(4, 4), 55);
  assert.equal(affinity(1, 5), 0);
  assert.equal(affinity(5, 1), 100);
});
test("optimiza la combinación global sin asignación voraz y respeta esfuerzo", async () => {
  const s = fixture(
    [4, 4],
    [4, 4],
    [
      [
        [5, 1],
        [5, 1],
      ],
      [
        [4, 1],
        [1, 5],
      ],
    ],
  );
  const r = await solveAssignment(s);
  assert.equal(r.score, 185);
  assert.equal(r.optimal, true);
  assert.equal(r.rows.find((r) => r.taskId === "t0").userId, "u1");
  assert.equal(r.rows.find((r) => r.taskId === "t1").userId, "u0");
});
test("capacidad total suficiente no garantiza factibilidad con tareas indivisibles", async () => {
  const s = fixture(
    [4, 4, 4],
    [6, 6],
    [
      [
        [5, 1],
        [5, 1],
        [5, 1],
      ],
      [
        [5, 1],
        [5, 1],
        [5, 1],
      ],
    ],
  );
  await assert.rejects(solveAssignment(s), /No existe un reparto/);
});
test("respeta el máximo de tareas y admite horas fraccionarias", async () => {
  const s = fixture(
    [0.5, 0.5, 0.5],
    [4, 4],
    [
      [
        [5, 1],
        [5, 1],
        [5, 1],
      ],
      [
        [2, 3],
        [2, 3],
        [2, 3],
      ],
    ],
    [1, 3],
  );
  const r = await solveAssignment(s);
  assert.equal(r.rows.filter((r) => r.userId === "u0").length, 1);
  assert.equal(r.effort, 1.5);
});
test("contrasta soluciones del solver con enumeración independiente de instancias pequeñas", async () => {
  for (let seed = 1; seed <= 8; seed++) {
    const efforts = [2, 1.5, 3, 1];
    const s = fixture(
      efforts,
      [4, 5, 4],
      Array.from({ length: 3 }, (_, i) =>
        efforts.map((_, j) => [
          1 + ((seed + i * 3 + j) % 5),
          1 + ((seed * 3 + i + j * 2) % 5),
        ]),
      ),
      [2, 2, 2],
    );
    let best = -1;
    for (let code = 0; code < 3 ** 4; code++) {
      let n = code,
        score = 0;
      const hours = [0, 0, 0],
        counts = [0, 0, 0];
      efforts.forEach((effort, j) => {
        const i = n % 3;
        n = Math.floor(n / 3);
        const r = s.ratings[`u${i}`][`t${j}`];
        hours[i] += effort;
        counts[i]++;
        score += affinity(r.interest, r.difficulty);
      });
      if (
        hours.every((h, i) => h <= s.participants[i].capacity && counts[i] <= 2)
      )
        best = Math.max(best, score);
    }
    assert.equal((await solveAssignment(s)).score, best);
  }
});
test("el desempate minimiza la mayor ocupación sin sacrificar afinidad", async () => {
  const s = fixture(
    [2, 2, 2, 2],
    [8, 8],
    [Array(4).fill([5, 1]), Array(4).fill([5, 1])],
  );
  const r = await solveAssignment(s);
  assert.equal(r.score, 400);
  assert.equal(r.balanced, true);
  assert.equal(r.rows.filter((r) => r.userId === "u0").length, 2);
});
