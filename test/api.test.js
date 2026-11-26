import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server/app.js";
import { openDatabase } from "../server/db.js";

test("flujo real de cuentas, invitación, encuesta, invalidación, asignación y ejecución", async (t) => {
  const store = openDatabase(":memory:");
  const server = createApp(store).listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  t.after(async () => {
    await new Promise((r) => server.close(r));
    store.close();
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  function client() {
    let cookie = "";
    return async (path, body, expected = 200) => {
      const response = await fetch(base + path, {
        method: body === undefined ? "GET" : "POST",
        headers: {
          "Content-Type": "application/json",
          "X-SprintMatch": "1",
          Cookie: cookie,
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
      if (response.headers.has("set-cookie"))
        cookie = response.headers.get("set-cookie").split(";")[0];
      const value = await response.json();
      assert.equal(response.status, expected, JSON.stringify(value));
      return value;
    };
  }
  const admin = client(),
    member = client(),
    outsider = client();
  const a = (
    await admin("/auth/register", {
      name: "Ana",
      email: "ana@test.local",
      password: "Prueba1234!",
    })
  ).user;
  const b = (
    await member("/auth/register", {
      name: "Luis",
      email: "luis@test.local",
      password: "Prueba1234!",
    })
  ).user;
  await outsider("/auth/register", {
    name: "Otro",
    email: "otro@test.local",
    password: "Prueba1234!",
  });
  assert.notEqual(
    store.raw.prepare("SELECT password FROM users WHERE id=?").get(a.id)
      .password,
    "Prueba1234!",
  );
  let p = (
    await admin(
      "/projects",
      { name: "Proyecto real", description: "Prueba integral" },
      201,
    )
  ).project;
  const act = (c, type, data = {}, expected = 200) =>
    c(`/projects/${p.id}/actions`, { type, ...data }, expected);
  await act(outsider, "invite", {}, 404);
  assert.equal((await outsider("/projects")).projects.length, 0);
  const invite = (await act(admin, "invite")).token;
  await member(`/invitations/${invite}/accept`, {});
  await member(`/invitations/${invite}/accept`, {});
  p = (await admin("/projects")).projects[0];
  assert.equal(p.members.length, 2);
  await act(member, "createSprint", {}, 403);
  let r = await act(admin, "createSprint", {
    name: "Sprint 1",
    objective: "Construir login",
    startDate: "2026-11-26",
    endDate: "2026-12-03",
  });
  const sid = r.sprintId;
  const action = (c, type, data = {}, expected = 200) =>
    act(c, type, { sprintId: sid, ...data }, expected);
  const taskBody = (title) => ({
    title,
    description: "Alcance de prueba",
    effort: 3,
    labelIds: [],
  });
  await action(admin, "saveTask", taskBody("API"));
  r = await action(admin, "saveTask", taskBody("Pantalla"));
  let s = r.project.sprints[0];
  await action(admin, "openPoll");
  await action(admin, "generate", {}, 400);
  await action(member, "submit", {}, 400);
  for (const who of [admin, member]) {
    for (const task of s.tasks)
      await action(who, "rate", {
        taskId: task.id,
        version: task.version,
        interest: 5,
        difficulty: 2,
      });
    await action(who, "submit");
  }
  const visible = (await member("/projects")).projects[0].sprints[0];
  assert.equal(Object.keys(visible.ratings).length, 1);
  assert.ok(visible.ratings[b.id]);
  assert.equal(visible.ratings[a.id], undefined);
  const oldTask = s.tasks[0];
  r = await action(admin, "saveTask", {
    ...taskBody("API"),
    taskId: oldTask.id,
    description: "Alcance modificado",
  });
  s = r.project.sprints[0];
  assert.equal(s.tasks[0].version, 2);
  await action(admin, "generate", {}, 400);
  await action(
    admin,
    "rate",
    { taskId: oldTask.id, version: 1, interest: 5, difficulty: 1 },
    409,
  );
  for (const who of [admin, member]) {
    await action(who, "rate", {
      taskId: oldTask.id,
      version: 2,
      interest: 5,
      difficulty: 2,
    });
    await action(who, "submit");
  }
  r = await action(admin, "generate");
  s = r.project.sprints[0];
  assert.equal(s.assignment.rows.length, 2);
  assert.equal(s.assignment.score, 180);
  assert.equal(s.status, "review");
  r = await action(admin, "confirm");
  s = r.project.sprints[0];
  assert.equal(s.status, "active");
  await action(admin, "saveTask", taskBody("Cambio tardío"), 400);
  await action(admin, "close", {}, 400);
  for (const task of s.tasks)
    await action(admin, "taskStatus", { taskId: task.id, status: "done" });
  r = await action(admin, "close");
  assert.equal(r.project.sprints[0].status, "closed");
  await act(admin, "revokeInvites");
  await outsider(`/invitations/${invite}/accept`, {}, 404);
  await admin("/auth/logout", {});
  assert.equal((await admin("/auth/me")).user, null);
  await admin("/projects", undefined, 401);
  await admin(
    "/auth/login",
    { email: "ana@test.local", password: "Incorrecta123" },
    401,
  );
  await admin("/auth/login", {
    email: "ana@test.local",
    password: "Prueba1234!",
  });
  assert.equal(
    (await admin("/projects")).projects[0].sprints[0].status,
    "closed",
  );
});

test("rechaza solicitudes entre orígenes y separa cada demostración", async (t) => {
  const store = openDatabase(":memory:"),
    server = createApp(store).listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  t.after(async () => {
    await new Promise((r) => server.close(r));
    store.close();
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const blocked = await fetch(`${base}/auth/demo`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-SprintMatch": "1",
      Origin: "https://otro.local",
    },
    body: "{}",
  });
  assert.equal(blocked.status, 403);
  const demos = [];
  for (let i = 0; i < 2; i++) {
    const response = await fetch(`${base}/auth/demo`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-SprintMatch": "1" },
      body: "{}",
    });
    const user = (await response.json()).user;
    const cookie = response.headers.get("set-cookie").split(";")[0];
    const projects = (
      await (
        await fetch(`${base}/projects`, { headers: { Cookie: cookie } })
      ).json()
    ).projects;
    assert.equal(projects.length, 1);
    assert.equal(projects[0].ownerId, user.id);
    demos.push(projects[0].id);
  }
  assert.notEqual(demos[0], demos[1]);
});
