import test from "node:test";
import assert from "node:assert/strict";
import { createDemoApi } from "../src/demo-api.js";
import { solveAssignment } from "../server/solver.js";

function memoryStorage() {
  const values = new Map();
  return { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) };
}
const client = (storage = memoryStorage()) => createDemoApi({ storage, solve: solveAssignment });
const project = async (api) => (await api("/projects")).projects[0];
const act = (api, p, type, extra = {}) => api(`/projects/${p.id}/actions`, { type, sprintId: p.sprints[0].id, ...extra });

test("demo pública calcula el óptimo, persiste localmente y permite ejecutar el tablero", async () => {
  const storage = memoryStorage(), api = client(storage);
  const { user } = await api("/auth/me"), p = await project(api);
  assert.equal(user.demo, true);
  assert.equal(p.members.length, 4);
  assert.equal(p.sprints[0].tasks.length, 8);
  const generated = await act(api, p, "generate");
  assert.equal(generated.project.sprints[0].assignment.score, 720);
  assert.equal(generated.project.sprints[0].assignment.optimal, true);
  const confirmed = await act(api, p, "confirm");
  assert.equal(confirmed.project.sprints[0].status, "active");
  for (const t of confirmed.project.sprints[0].tasks) await act(api, p, "taskStatus", { taskId: t.id, status: "done" });
  await act(api, p, "close");
  assert.equal((await project(client(storage))).sprints[0].status, "closed");
  assert.equal((await project(client())).sprints[0].status, "voting");
  await api("/demo/reset", {});
  assert.equal((await project(api)).sprints[0].assignment, null);
});

test("cambiar alcance invalida respuestas y exige evaluaciones vigentes antes del cálculo", async () => {
  const api = client(), p = await project(api), t = p.sprints[0].tasks[0];
  await act(api, p, "generate");
  const edited = await act(api, p, "saveTask", { taskId: t.id, title: `${t.title} actualizado`, description: t.description, effort: t.effort, labelIds: t.labelIds });
  assert.equal(edited.project.sprints[0].tasks[0].version, 2);
  assert.equal(edited.project.sprints[0].assignment, null);
  await assert.rejects(act(api, p, "generate"), /Faltan participantes/);
  await act(api, p, "syntheticRatings");
  assert.equal((await act(api, p, "generate")).project.sprints[0].assignment.rows.length, 8);
});

test("simular miembros conserva permisos y privacidad; una operación inválida no altera datos", async () => {
  const api = client(), p = await project(api), member = p.members[1];
  await api("/demo/persona", { userId: member.userId });
  const visible = await project(api);
  assert.deepEqual(Object.keys(visible.sprints[0].ratings), [member.userId]);
  await assert.rejects(act(api, p, "generate"), /administrador/);
  await api("/demo/persona", { userId: p.ownerId });
  const before = await project(api);
  await assert.rejects(act(api, p, "participants", { participants: [{ ...p.sprints[0].participants[0], capacity: -5 }] }), /Capacidad/);
  assert.deepEqual(await project(api), before);
  const added = await act(api, p, "addDemoMember", { name: "Sofía Vargas" });
  assert.equal(added.project.members.length, 5);
  assert.equal(added.project.sprints[0].participants.length, 4);
});
