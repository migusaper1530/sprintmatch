import express from "express";
import {
  randomBytes,
  scrypt as rawScrypt,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { promisify } from "node:util";
import { Worker } from "node:worker_threads";
import {
  AppError,
  check,
  id,
  text,
  hours,
  newProject,
  newSprint,
  visibleProject,
  complete,
  invalidate,
  fingerprint,
} from "./domain.js";
import { demoProject } from "./demo.js";

const scrypt = promisify(rawScrypt);
const sha = (value) => createHash("sha256").update(value).digest("hex");
const safeUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  demo: !!u.demo,
});
const token = () => randomBytes(32).toString("hex");
async function hashPassword(password) {
  const salt = token();
  return `${salt}:${(await scrypt(password, salt, 64)).toString("hex")}`;
}
async function verifyPassword(value, password) {
  const [salt, hash] = value.split(":");
  return timingSafeEqual(
    Buffer.from(hash, "hex"),
    await scrypt(password, salt, 64),
  );
}
function solveInWorker(sprint) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./solver-worker.js", import.meta.url), {
      workerData: sprint,
    });
    const timer = setTimeout(() => {
      worker.terminate();
      reject(
        new AppError(
          "El cálculo tardó demasiado. Reduce la cantidad de tareas o integrantes.",
        ),
      );
    }, 10000);
    worker.once("message", (message) => {
      clearTimeout(timer);
      message.error
        ? reject(new AppError(message.error))
        : resolve(message.result);
    });
    worker.once("error", () => {
      clearTimeout(timer);
      reject(
        new AppError(
          "No se pudo completar el cálculo. Vuelve a intentarlo.",
          500,
        ),
      );
    });
    worker.once("exit", (code) => {
      clearTimeout(timer);
      if (code !== 0)
        reject(
          new AppError("El cálculo se interrumpió. Vuelve a intentarlo.", 500),
        );
    });
  });
}

export function createApp(store) {
  const app = express(),
    db = store.raw,
    attempts = new Map(),
    computing = new Set();
  app.disable("x-powered-by");
  app.use("/api", (req, res, next) => {
    res.set({
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "same-origin",
    });
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      const origin = req.get("origin");
      if (origin) {
        try {
          check(
            new URL(origin).host === req.get("host"),
            "Solicitud desde un origen no permitido.",
            403,
          );
        } catch {
          return res
            .status(403)
            .json({ message: "Solicitud desde un origen no permitido." });
        }
      }
      if (req.get("X-SprintMatch") !== "1" || !req.is("application/json"))
        return res
          .status(403)
          .json({ message: "Solicitud no válida. Recarga la aplicación." });
    }
    next();
  });
  app.use(express.json({ limit: "256kb" }));
  app.use("/api", (req, res, next) => {
    const raw = req.headers.cookie
      ?.split(";")
      .map((s) => s.trim())
      .find((s) => s.startsWith("sm_session="))
      ?.slice(11);
    if (raw && /^[a-f0-9]{64}$/.test(raw))
      req.user = db
        .prepare(
          "SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token=? AND s.expires>?",
        )
        .get(sha(raw), Date.now());
    next();
  });
  const requireUser = (req, res, next) =>
    req.user
      ? next()
      : res.status(401).json({ message: "Inicia sesión para continuar." });
  function session(user, res) {
    const raw = token();
    db.prepare("DELETE FROM sessions WHERE expires < ?").run(Date.now());
    db.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(
      sha(raw),
      user.id,
      Date.now() + 7 * 86400000,
    );
    res.cookie("sm_session", raw, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.COOKIE_SECURE === "true",
      maxAge: 7 * 86400000,
      path: "/",
    });
    return safeUser(user);
  }
  app.get("/api/health", (req, res) => res.json({ ok: true }));
  app.get("/api/auth/me", (req, res) =>
    res.json({ user: req.user ? safeUser(req.user) : null }),
  );
  app.post("/api/auth/:action", async (req, res) => {
    const action = req.params.action;
    if (action === "logout") {
      const raw = req.headers.cookie
        ?.split(";")
        .map((s) => s.trim())
        .find((s) => s.startsWith("sm_session="))
        ?.slice(11);
      if (raw) db.prepare("DELETE FROM sessions WHERE token=?").run(sha(raw));
      return res.clearCookie("sm_session", { path: "/" }).json({ ok: true });
    }
    const now = Date.now(),
      previous = attempts.get(req.ip);
    const attempt =
      previous && now - previous.time < 900000
        ? previous
        : { time: now, count: 0 };
    if (attempts.size > 2000)
      for (const [key, value] of attempts)
        if (now - value.time >= 900000) attempts.delete(key);
    attempt.count++;
    attempts.set(req.ip, attempt);
    check(
      attempt.count <= 50,
      "Demasiados intentos. Espera 15 minutos y vuelve a intentarlo.",
      429,
    );
    if (action === "demo") {
      const user = {
        id: id(),
        name: "Alex Rivera",
        email: `demo-${token().slice(0, 16)}@ejemplo.local`,
        demo: 1,
      };
      db.prepare("INSERT INTO users VALUES (?, ?, ?, ?, ?)").run(
        user.id,
        user.name,
        user.email,
        await hashPassword(token()),
        1,
      );
      store.saveProject(demoProject(user));
      return res.json({ user: session(user, res) });
    }
    check(["register", "login"].includes(action), "Acción desconocida.", 404);
    const email = text(req.body.email, "Correo", 254).toLowerCase();
    check(
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
      "Escribe un correo válido.",
    );
    const password = req.body.password;
    check(
      typeof password === "string" &&
        password.length >= 8 &&
        password.length <= 128,
      "La contraseña debe tener entre 8 y 128 caracteres.",
    );
    let user = db.prepare("SELECT * FROM users WHERE email=?").get(email);
    if (action === "register") {
      check(!user, "Ya existe una cuenta con ese correo.", 409);
      user = {
        id: id(),
        name: text(req.body.name, "Nombre", 80),
        email,
        demo: 0,
      };
      const hashed = await hashPassword(password);
      try {
        db.prepare("INSERT INTO users VALUES (?, ?, ?, ?, 0)").run(
          user.id,
          user.name,
          email,
          hashed,
        );
      } catch (e) {
        if (String(e).includes("UNIQUE"))
          throw new AppError("Ya existe una cuenta con ese correo.", 409);
        throw e;
      }
    } else {
      check(
        user && !user.demo && (await verifyPassword(user.password, password)),
        "Correo o contraseña incorrectos.",
        401,
      );
    }
    res.json({ user: session(user, res) });
  });
  app.use("/api", requireUser);
  app.get("/api/projects", (req, res) =>
    res.json({
      projects: store
        .projectsFor(req.user.id)
        .map((p) => visibleProject(p, req.user)),
    }),
  );
  app.post("/api/projects", (req, res) => {
    const project = newProject(req.user, req.body.name, req.body.description);
    store.saveProject(project);
    res.status(201).json({ project: visibleProject(project, req.user) });
  });
  app.get("/api/invitations/:token", (req, res) => {
    const invite = db
      .prepare(
        "SELECT * FROM invites WHERE token=? AND revoked=0 AND expires>?",
      )
      .get(sha(req.params.token), Date.now());
    check(
      invite,
      "La invitación venció o fue revocada. Solicita un enlace nuevo.",
      404,
    );
    const p = store.getProject(invite.project_id);
    res.json({
      name: p.name,
      description: p.description,
      member: p.members.some((m) => m.userId === req.user.id),
    });
  });
  app.post("/api/invitations/:token/accept", (req, res) => {
    const invite = db
      .prepare(
        "SELECT * FROM invites WHERE token=? AND revoked=0 AND expires>?",
      )
      .get(sha(req.params.token), Date.now());
    check(
      invite,
      "La invitación venció o fue revocada. Solicita un enlace nuevo.",
      404,
    );
    const p = store.getProject(invite.project_id);
    if (!p.members.some((m) => m.userId === req.user.id)) {
      check(
        p.members.length < 25,
        "Este proyecto admite hasta 25 integrantes.",
      );
      p.members.push({
        userId: req.user.id,
        name: req.user.name,
        email: req.user.email,
        role: "member",
      });
      store.saveProject(p);
    }
    res.json({ projectId: p.id });
  });
  app.post("/api/projects/:id/actions", async (req, res) => {
    let p = store.getProject(req.params.id);
    check(
      p && p.members.some((m) => m.userId === req.user.id),
      "Proyecto no encontrado.",
      404,
    );
    const b = req.body,
      admin = p.ownerId === req.user.id;
    const memberActions = ["rate", "submit", "taskStatus"];
    check(
      admin || memberActions.includes(b.type),
      "Solo el administrador puede realizar esta acción.",
      403,
    );
    let s = b.sprintId ? p.sprints.find((s) => s.id === b.sprintId) : null;
    if (b.sprintId) check(s, "Sprint no encontrado.", 404);
    const needSprint = () => check(s, "Selecciona un sprint.");
    const editable = () => {
      needSprint();
      check(
        ["draft", "voting", "review"].includes(s.status),
        "Este sprint ya está en ejecución o cerrado.",
      );
    };
    switch (b.type) {
      case "invite": {
        const raw = token();
        db.prepare("INSERT INTO invites VALUES (?, ?, ?, 0)").run(
          sha(raw),
          p.id,
          Date.now() + 7 * 86400000,
        );
        return res.json({
          token: raw,
          expires: new Date(Date.now() + 7 * 86400000).toISOString(),
        });
      }
      case "revokeInvites":
        db.prepare("UPDATE invites SET revoked=1 WHERE project_id=?").run(p.id);
        break;
      case "createSprint": {
        check(p.sprints.length < 50, "Este proyecto admite hasta 50 sprints.");
        s = newSprint(b.name, b.objective, b.startDate, b.endDate, p.members);
        p.sprints.push(s);
        break;
      }
      case "label": {
        const name = text(b.name, "Etiqueta", 30);
        check(/^#[a-fA-F0-9]{6}$/.test(b.color), "Elige un color válido.");
        check(p.labels.length < 30, "Puedes crear hasta 30 etiquetas.");
        check(
          !p.labels.some((l) => l.name.toLowerCase() === name.toLowerCase()),
          "Ya existe una etiqueta con ese nombre.",
        );
        p.labels.push({ id: id(), name, color: b.color });
        break;
      }
      case "saveTask": {
        editable();
        const title = text(b.title, "Título", 200),
          description = text(b.description, "Descripción", 10000),
          effort = hours(b.effort);
        check(
          Array.isArray(b.labelIds) &&
            b.labelIds.every((l) => p.labels.some((x) => x.id === l)),
          "Hay etiquetas no válidas.",
        );
        const task = b.taskId && s.tasks.find((t) => t.id === b.taskId);
        if (b.taskId) check(task, "Tarea no encontrada.", 404);
        if (task) {
          const scopeChanged =
            title !== task.title ||
            description !== task.description ||
            effort !== task.effort;
          Object.assign(task, {
            title,
            description,
            effort,
            labelIds: [...new Set(b.labelIds)],
          });
          if (scopeChanged) {
            task.version++;
            s.submitted = {};
            invalidate(s);
          }
        } else {
          check(s.tasks.length < 100, "Este sprint admite hasta 100 tareas.");
          const code = `${p.key}-${1 + p.sprints.flatMap((x) => x.tasks).reduce((max, t) => Math.max(max, Number(t.code.split("-").at(-1)) || 0), 0)}`;
          s.tasks.push({
            id: id(),
            code,
            title,
            description,
            effort,
            labelIds: [...new Set(b.labelIds)],
            version: 1,
            assigneeId: null,
            status: "pending",
          });
          s.submitted = {};
          invalidate(s);
        }
        break;
      }
      case "deleteTask":
        editable();
        check(
          s.tasks.some((t) => t.id === b.taskId),
          "Tarea no encontrada.",
          404,
        );
        s.tasks = s.tasks.filter((t) => t.id !== b.taskId);
        s.submitted = {};
        invalidate(s);
        break;
      case "participants": {
        editable();
        check(
          Array.isArray(b.participants) &&
            b.participants.length > 0 &&
            b.participants.length <= 25,
          "Selecciona entre 1 y 25 participantes.",
        );
        const seen = new Set();
        const participants = b.participants.map((m) => {
          check(
            p.members.some((u) => u.userId === m.userId) && !seen.has(m.userId),
            "Participante inválido o repetido.",
          );
          seen.add(m.userId);
          check(
            Number.isInteger(m.maxTasks) &&
              m.maxTasks >= 1 &&
              m.maxTasks <= 100,
            "El límite debe estar entre 1 y 100 tareas.",
          );
          return {
            userId: m.userId,
            capacity: hours(m.capacity, "Capacidad"),
            maxTasks: m.maxTasks,
          };
        });
        const previous = new Set(s.participants.map((m) => m.userId));
        s.participants = participants;
        s.ratings = Object.fromEntries(
          Object.entries(s.ratings).filter(([uid]) => seen.has(uid)),
        );
        s.submitted = Object.fromEntries(
          Object.entries(s.submitted).filter(
            ([uid]) => seen.has(uid) && previous.has(uid),
          ),
        );
        invalidate(s);
        break;
      }
      case "openPoll":
        needSprint();
        check(
          s.status === "draft" && s.tasks.length && s.participants.length,
          "Prepara tareas y participantes antes de abrir la encuesta.",
        );
        s.status = "voting";
        break;
      case "reopen":
        needSprint();
        check(
          ["voting", "review"].includes(s.status),
          "Solo se puede volver a preparar un sprint sin iniciar.",
        );
        invalidate(s);
        s.status = "draft";
        break;
      case "rate": {
        needSprint();
        check(s.status === "voting", "La encuesta no está abierta.");
        check(
          s.participants.some((m) => m.userId === req.user.id),
          "No participas en este sprint.",
          403,
        );
        const task = s.tasks.find((t) => t.id === b.taskId);
        check(task, "Tarea no encontrada.", 404);
        check(
          b.version === task.version,
          "La tarea cambió. Recarga y evalúa su versión actual.",
          409,
        );
        check(
          [b.interest, b.difficulty].every(
            (n) => Number.isInteger(n) && n >= 1 && n <= 5,
          ),
          "Califica interés y dificultad entre 1 y 5.",
        );
        s.ratings[req.user.id] ||= {};
        s.ratings[req.user.id][task.id] = {
          interest: b.interest,
          difficulty: b.difficulty,
          version: task.version,
        };
        s.submitted[req.user.id] = false;
        invalidate(s);
        break;
      }
      case "submit":
        needSprint();
        check(
          s.status === "voting" &&
            s.participants.some((m) => m.userId === req.user.id),
          "No puedes entregar esta encuesta.",
        );
        check(
          complete(s, req.user.id),
          "Evalúa todas las tareas antes de entregar.",
        );
        s.submitted[req.user.id] = true;
        break;
      case "generate": {
        needSprint();
        check(
          ["voting", "review"].includes(s.status),
          "Abre y completa la encuesta antes de asignar.",
        );
        check(
          s.participants.length &&
            s.participants.every(
              (m) => s.submitted[m.userId] && complete(s, m.userId),
            ),
          "Faltan participantes por entregar todas sus respuestas.",
        );
        const runKey = `${p.id}:${s.id}`;
        check(!computing.has(runKey), "Ya hay un cálculo en curso.");
        const snapshot = fingerprint(s);
        computing.add(runKey);
        let assignment;
        try {
          assignment = await solveInWorker(s);
        } finally {
          computing.delete(runKey);
        }
        p = store.getProject(p.id);
        s = p.sprints.find((x) => x.id === s.id);
        check(
          ["voting", "review"].includes(s.status) &&
            fingerprint(s) === snapshot,
          "El sprint cambió durante el cálculo. Genera una propuesta nueva.",
          409,
        );
        s.assignment = {
          ...assignment,
          fingerprint: snapshot,
          generatedBy: req.user.id,
        };
        s.status = "review";
        break;
      }
      case "confirm": {
        needSprint();
        check(
          s.status === "review" &&
            s.assignment &&
            s.assignment.fingerprint === fingerprint(s),
          "La propuesta ya no está vigente. Vuelve a calcular.",
          409,
        );
        for (const t of s.tasks) {
          t.assigneeId = s.assignment.rows.find(
            (r) => r.taskId === t.id,
          ).userId;
          t.status = "pending";
        }
        s.assignment.confirmed = true;
        s.assignment.confirmedBy = req.user.id;
        s.assignment.confirmedAt = new Date().toISOString();
        s.history.push(structuredClone(s.assignment));
        s.status = "active";
        break;
      }
      case "taskStatus": {
        needSprint();
        check(
          s.status === "active",
          "El sprint debe estar en curso para actualizar tareas.",
        );
        const task = s.tasks.find((t) => t.id === b.taskId);
        check(task, "Tarea no encontrada.", 404);
        check(
          admin || task.assigneeId === req.user.id,
          "Solo puedes actualizar tus tareas.",
          403,
        );
        check(
          ["pending", "progress", "review", "done"].includes(b.status),
          "Estado no válido.",
        );
        task.status = b.status;
        break;
      }
      case "close":
        needSprint();
        check(
          s.status === "active" && s.tasks.every((t) => t.status === "done"),
          "Termina todas las tareas antes de cerrar el sprint.",
        );
        s.status = "closed";
        break;
      default:
        throw new AppError("Acción desconocida.", 404);
    }
    store.saveProject(p);
    res.json({ project: visibleProject(p, req.user), sprintId: s?.id });
  });
  app.use("/api", (req, res) =>
    res.status(404).json({ message: "Ruta no encontrada." }),
  );
  app.use((error, req, res, next) => {
    if (!error.status) console.error(error);
    res
      .status(error.status || 500)
      .json({
        message: error.status
          ? error.message
          : "Ocurrió un error. Vuelve a intentarlo.",
      });
  });
  return app;
}
