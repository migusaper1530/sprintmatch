import React, { useEffect, useState } from "react";
const STATIC_DEMO = import.meta.env.VITE_STATIC_DEMO === "true";
let demoClient;
import {
  LayoutGrid,
  ListTodo,
  Plus,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ArrowUpRight,
  LogOut,
  Users,
  FolderKanban,
  Check,
  X,
  Copy,
  CalendarDays,
  MoreHorizontal,
  Circle,
  Clock3,
  SlidersHorizontal,
  Search,
  Sparkles,
  CheckCircle2,
  CircleHelp,
  BarChart3,
  Pencil,
  Trash2,
  Menu,
  Link2,
  ShieldCheck,
  Target,
  Layers,
  BookOpen,
  LoaderCircle,
  CircleAlert,
} from "lucide-react";

const phaseNames = {
  draft: "En preparación",
  voting: "Encuesta abierta",
  review: "Lista para revisar",
  active: "En curso",
  closed: "Cerrado",
};
const stateNames = {
  pending: "Pendiente",
  progress: "En progreso",
  review: "En revisión",
  done: "Terminada",
};
const tabs = [
  ["tasks", "Tareas", ListTodo],
  ["poll", "Encuesta", Users],
  ["assignment", "Asignación", Sparkles],
  ["board", "Tablero", LayoutGrid],
];
const colors = [
  "#2459D3",
  "#6D50C4",
  "#117D75",
  "#AF6809",
  "#C84C72",
  "#596779",
];
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const h = (value) =>
  new Intl.NumberFormat("es", { maximumFractionDigits: 1 }).format(value || 0);
const initials = (name) =>
  name
    ?.split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase() || "?";
const date = (value) =>
  value
    ? new Intl.DateTimeFormat("es", { day: "numeric", month: "short" }).format(
        new Date(`${value}T12:00:00`),
      )
    : "Sin fecha";
async function api(path, body) {
  if (STATIC_DEMO) {
    demoClient ||= import("./demo-api.js").then(({ createDemoApi }) =>
      createDemoApi({ storage: window.localStorage }),
    );
    return (await demoClient)(path, body);
  }
  const response = await fetch(`/api${path}`, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", "X-SprintMatch": "1" },
    ...(body !== undefined
      ? { method: "POST", body: JSON.stringify(body) }
      : {}),
  });
  const result = await response.json();
  if (!response.ok)
    throw new Error(result.message || "No se pudo completar la solicitud.");
  return result;
}
function Logo({ small = false }) {
  return (
    <div className={`brand ${small ? "small" : ""}`}>
      <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" />
      <span>
        Sprint<span>Match</span>
      </span>
    </div>
  );
}
function Avatar({ name, index = 0, size = "", title }) {
  return (
    <span
      className={`avatar ${size}`}
      style={{ "--avatar": colors[index % colors.length] }}
      title={title || name}
    >
      {initials(name)}
    </span>
  );
}
function Badge({ label }) {
  return (
    label && (
      <span
        className="label"
        style={{ color: label.color, background: `${label.color}12` }}
      >
        <span style={{ background: label.color }} />
        {label.name}
      </span>
    )
  );
}
function Button({ children, icon: Icon, className = "", ...props }) {
  return (
    <button className={`btn ${className}`} {...props}>
      {Icon && <Icon size={16} />}
      {children}
    </button>
  );
}
function Empty({ icon: Icon = FolderKanban, title, children, action }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon size={27} />
      </span>
      <h2>{title}</h2>
      <p>{children}</p>
      {action}
    </div>
  );
}
function Phase({ status }) {
  return (
    <span className={`phase ${status}`}>
      <span />
      {phaseNames[status]}
    </span>
  );
}
function Modal({ title, children, onClose, wide = false }) {
  useEffect(() => {
    const before = document.activeElement;
    const handler = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        const nodes = [
          ...document.querySelectorAll(
            ".modal button:not(:disabled), .modal input:not(:disabled), .modal textarea, .modal select, .modal a[href]",
          ),
        ];
        if (!nodes.length) return;
        if (e.shiftKey && document.activeElement === nodes[0]) {
          e.preventDefault();
          nodes.at(-1).focus();
        }
        if (!e.shiftKey && document.activeElement === nodes.at(-1)) {
          e.preventDefault();
          nodes[0].focus();
        }
      }
    };
    document.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    document.querySelector(".modal input, .modal button")?.focus();
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
      before?.focus();
    };
  }, []);
  return (
    <div
      className="overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className={`modal ${wide ? "wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="modal-head">
          <h2>{title}</h2>
          <button
            className="icon-btn"
            onClick={onClose}
            aria-label="Cerrar ventana"
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
function Field({ label, children, help }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {help && <small>{help}</small>}
    </label>
  );
}

function Auth({ onUser, invite }) {
  const [register, setRegister] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e, demo = false) {
    e?.preventDefault();
    setBusy(true);
    setError("");
    try {
      const body = demo ? {} : Object.fromEntries(new FormData(e.target));
      const r = await api(
        `/auth/${demo ? "demo" : register ? "register" : "login"}`,
        body,
      );
      onUser(r.user);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (STATIC_DEMO) return (
    <main className="demo-welcome">
      <Logo />
      <h1>Explora SprintMatch</h1>
      <p>Demostración con un equipo ficticio, ocho tareas y valoraciones sintéticas. Calcula una asignación real con GLPK y muestra el tablero.</p>
      <Button className="primary" icon={Sparkles} disabled={busy} onClick={() => submit(null, true)}>
        {busy ? "Abriendo…" : "Abrir demostración"}
      </Button>
      {error && <p role="alert" className="form-error">{error}</p>}
      <small>Los cambios se guardan solo en este navegador. Las cuentas y las invitaciones compartidas están disponibles al ejecutar la versión con servidor.</small>
    </main>
  );
  return (
    <div className="auth-page">
      <div className="auth-story">
        <Logo />
        <div className="auth-copy">
          <span className="auth-note">
            <span /> Planificación con propósito
          </span>
          <h1>
            Buen trabajo.
            <br />
            Bien repartido.
          </h1>
          <p>
            Convierte las preferencias de tu equipo en un sprint que todos
            puedan hacer suyo.
          </p>
          <div className="auth-preview">
            <div>
              <span className="mini-icon">
                <Sparkles size={18} />
              </span>
              <strong>Cada tarea encuentra su lugar</strong>
              <CheckCircle2 size={18} />
            </div>
            <div className="preview-person">
              <Avatar name="Valentina Rojas" index={1} />
              <span>
                Diseño del registro<small>Interés 5/5 · Dificultad 2/5</small>
              </span>
              <b>
                90<span>/100</span>
              </b>
            </div>
            <div className="preview-person">
              <Avatar name="Diego Mendoza" index={2} />
              <span>
                API de autenticación<small>8 h de 12 h disponibles</small>
              </span>
              <div className="mini-bars">
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>
            </div>
          </div>
          <div className="auth-values">
            <span>
              <Users size={17} /> Preferencias del equipo
            </span>
            <span>
              <Clock3 size={17} /> Capacidad real
            </span>
          </div>
        </div>
        <p className="auth-foot">
          Menos decisiones a ciegas. Más trabajo en equipo.
        </p>
      </div>
      <main className="auth-form">
        <div className="auth-form-inner">
          <span className="form-symbol">
            <Layers size={25} />
          </span>
          <h2>
            {register
              ? "Tu próximo sprint empieza aquí"
              : "Volvamos a construir"}
          </h2>
          <p>
            {invite
              ? "Inicia sesión o crea una cuenta para aceptar la invitación."
              : register
                ? "Crea tu cuenta y reúne a tu equipo."
                : "Entra a tu espacio de trabajo."}
          </p>
          <form onSubmit={submit}>
            {register && (
              <Field label="Tu nombre">
                <input
                  name="name"
                  autoComplete="name"
                  required
                  maxLength={80}
                  placeholder="¿Cómo te llamas?"
                />
              </Field>
            )}
            <Field label="Correo electrónico">
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="tu@correo.com"
              />
            </Field>
            <Field label="Contraseña">
              <input
                name="password"
                type="password"
                autoComplete={register ? "new-password" : "current-password"}
                required
                minLength={8}
                maxLength={128}
                placeholder="Mínimo 8 caracteres"
              />
            </Field>
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <Button className="primary full" disabled={busy}>
              {busy
                ? "Un momento…"
                : register
                  ? "Crear cuenta"
                  : "Iniciar sesión"}
            </Button>
          </form>
          <p className="auth-switch">
            {register ? "¿Ya tienes cuenta?" : "¿Primera vez aquí?"}{" "}
            <button
              onClick={() => {
                setRegister(!register);
                setError("");
              }}
            >
              {register ? "Inicia sesión" : "Crea una cuenta"}
            </button>
          </p>
          <div className="or">
            <span>O explora primero</span>
          </div>
          <Button
            icon={Sparkles}
            className="full demo-btn"
            disabled={busy}
            onClick={() => submit(null, true)}
          >
            Probar un proyecto de ejemplo
          </Button>
          <small className="demo-help">
            Un equipo, ocho tareas y una encuesta lista.
            <br />
            Sin crear una cuenta personal.
          </small>
        </div>
        <div className="auth-form-foot">
          <ShieldCheck size={15} /> Tus proyectos, en tu espacio.
        </div>
      </main>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(undefined),
    [projects, setProjects] = useState([]),
    [selected, setSelected] = useState(null),
    [sprintId, setSprintId] = useState(null),
    [tab, setTab] = useState(STATIC_DEMO ? "assignment" : "tasks"),
    [view, setView] = useState("project"),
    [modal, setModal] = useState(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(false),
    [mobile, setMobile] = useState(false),
    [search, setSearch] = useState("");
  const [invite, setInvite] = useState(
    new URLSearchParams(location.search).get("invite"),
  );
  const p = projects.find((x) => x.id === selected),
    s = p?.sprints.find((x) => x.id === sprintId) || p?.sprints.at(-1),
    admin = p?.ownerId === user?.id;
  useEffect(() => {
    api("/auth/me")
      .then((r) => setUser(r.user))
      .catch((e) => {
        setError(e.message);
        setUser(null);
      });
  }, []);
  async function load() {
    setLoading(true);
    try {
      const { projects } = await api("/projects");
      setProjects(projects);
      if (!selected || !projects.some((p) => p.id === selected)) {
        let pref = {};
        try {
          pref = JSON.parse(
            localStorage.getItem(`sm.navigation.${user.id}`) || "{}",
          );
        } catch {}
        const project =
          projects.find((p) => p.id === pref.project) || projects[0];
        setSelected(project?.id);
        setSprintId(
          project?.sprints.find((s) => s.id === pref.sprint)?.id ||
            project?.sprints.at(-1)?.id,
        );
        if (tabs.some((t) => t[0] === pref.tab)) setTab(pref.tab);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    if (user) load();
  }, [user?.id]);
  useEffect(() => {
    if (user && selected && projects.some((p) => p.id === selected))
      localStorage.setItem(
        `sm.navigation.${user.id}`,
        JSON.stringify({ project: selected, sprint: sprintId, tab }),
      );
  }, [user?.id, selected, sprintId, tab]);
  useEffect(() => {
    if (!user) return;
    let live = true;
    const refresh = async () => {
      if (busy || document.visibilityState === "hidden") return;
      try {
        const r = await api("/projects");
        if (live)
          setProjects((previous) =>
            JSON.stringify(previous) === JSON.stringify(r.projects)
              ? previous
              : r.projects,
          );
      } catch {}
    };
    const timer = setInterval(refresh, 5000);
    window.addEventListener("focus", refresh);
    return () => {
      live = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [user?.id, busy]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (!user || !invite) return;
    api(`/invitations/${encodeURIComponent(invite)}`)
      .then((r) => setModal({ type: "accept", ...r, token: invite }))
      .catch((e) => {
        setError(e.message);
        setInvite(null);
        history.replaceState(null, "", location.pathname);
      });
  }, [user?.id, invite]);
  async function action(type, data = {}, message) {
    setBusy(true);
    setError("");
    try {
      const r = await api(`/projects/${p.id}/actions`, {
        type,
        sprintId: s?.id,
        ...data,
      });
      if (r.project)
        setProjects((ps) =>
          ps.map((x) => (x.id === r.project.id ? r.project : x)),
        );
      if (r.sprintId) setSprintId(r.sprintId);
      if (message) setNotice(message);
      return r;
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setBusy(false);
    }
  }
  const run = (type, data, message) =>
    action(type, data, message).catch(() => {});
  const chooseProject = (pid) => {
    setSelected(pid);
    setSprintId(projects.find((p) => p.id === pid)?.sprints.at(-1)?.id);
    setView("project");
    setTab("tasks");
    setMobile(false);
    setSearch("");
  };
  async function logout() {
    try {
      await api("/auth/logout", {});
      setUser(null);
      setProjects([]);
      setSelected(null);
      setModal(null);
    } catch (e) {
      setError(e.message);
    }
  }
  if (user === undefined)
    return (
      <div className="boot">
        <Logo />
        <LoaderCircle className="spin" />
      </div>
    );
  if (!user) return <Auth onUser={setUser} invite={invite} />;
  const done = s?.progress.filter((m) => m.submitted).length || 0,
    allDone = !!s?.participants.length && done === s.participants.length;
  const effort = s?.tasks.reduce((n, t) => n + t.effort, 0) || 0,
    capacity = s?.participants.reduce((n, m) => n + m.capacity, 0) || 0;
  const selectedTasks =
    s?.tasks.filter((t) =>
      `${t.title} ${t.code} ${p.labels
        .filter((l) => t.labelIds.includes(l.id))
        .map((l) => l.name)
        .join(" ")}`
        .toLowerCase()
        .includes(search.toLowerCase()),
    ) || [];
  return (
    <div className={`app-shell ${mobile ? "mobile-open" : ""}`}>
      {mobile && (
        <button
          className="sidebar-backdrop"
          onClick={() => setMobile(false)}
          aria-label="Cerrar navegación"
        />
      )}
      <aside className="sidebar">
        <Logo />
        <div className="workspace">
          <span className="workspace-symbol">S</span>
          <span>
            Mi espacio de trabajo
            <small>
              {user.demo ? "Proyecto de demostración" : "Tu equipo, conectado"}
            </small>
          </span>
        </div>
        <nav aria-label="Navegación principal">
          <button
            className={view === "projects" ? "active" : ""}
            onClick={() => {
              setView("projects");
              setMobile(false);
            }}
          >
            <FolderKanban size={18} />
            Mis proyectos<span className="nav-count">{projects.length}</span>
          </button>
          <button
            className={view === "mine" ? "active" : ""}
            onClick={() => {
              setView("mine");
              setMobile(false);
            }}
          >
            <ListTodo size={18} />
            Mis tareas
          </button>
        </nav>
        <div className="nav-section-head">
          <span>Proyectos</span>
          <button
            className="icon-btn"
            onClick={() => setModal({ type: "project" })}
            aria-label="Crear proyecto"
          >
            <Plus size={16} />
          </button>
        </div>
        <div className="project-nav">
          {projects.map((project, i) => (
            <button
              key={project.id}
              className={
                view === "project" && selected === project.id ? "selected" : ""
              }
              onClick={() => chooseProject(project.id)}
            >
              <span
                className="project-dot"
                style={{ background: colors[i % colors.length] }}
              >
                {project.name[0]}
              </span>
              <span>{project.name}</span>
              {selected === project.id && <ChevronDown size={14} />}
            </button>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-symbol">
              <Sparkles size={18} />
            </span>
            <strong>Una buena combinación.</strong>
            <p>Interés, facilidad y tiempo disponible. Todo cuenta.</p>
            <button onClick={() => setModal({ type: "formula" })}>
              Cómo funciona la asignación <CircleHelp size={14} />
            </button>
          </div>
          <button className="profile" onClick={logout} title="Cerrar sesión">
            <Avatar name={user.name} />
            <span>
              {user.name}
              <small>{user.demo ? "Modo de ejemplo" : "Cuenta personal"}</small>
            </span>
            <LogOut size={16} />
          </button>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <button
            className="icon-btn mobile-menu"
            onClick={() => setMobile(true)}
            aria-label="Abrir navegación"
          >
            <Menu size={21} />
          </button>
          <div className="breadcrumb">
            <button onClick={() => setView("projects")}>Proyectos</button>
            {p && view === "project" && (
              <>
                <ChevronRight size={14} />
                <span>{p.name}</span>
                {s && (
                  <>
                    <ChevronRight size={14} />
                    <span>
                      Sprint {String(p.sprints.indexOf(s) + 1).padStart(2, "0")}
                    </span>
                  </>
                )}
              </>
            )}
          </div>
          <div className="topbar-right">
            {user.demo && <span className="demo-pill">Datos de ejemplo</span>}
            <button
              className="icon-btn"
              aria-label="Cómo funciona SprintMatch"
              onClick={() => setModal({ type: "formula" })}
            >
              <CircleHelp size={18} />
            </button>
            <Avatar name={user.name} size="sm" />
          </div>
        </header>
        {STATIC_DEMO && (
          <section className="pages-demo" aria-label="Controles de demostración">
            <div className="demo-description">
              <strong>Demostración con datos sintéticos</strong>
              <p>Genera la asignación, revisa las afinidades y confirma para abrir el tablero. Cambios guardados solo en este navegador.</p>
            </div>
            <div className="demo-controls">
              {p && <label>
                <span>Ver como</span>
                <select aria-label="Ver como integrante" value={user.id} disabled={busy} onChange={async (e) => {
                  setBusy(true);
                  try {
                    const r = await api("/demo/persona", { userId: e.target.value });
                    setProjects([]); setSelected(null); setModal(null); setUser(r.user);
                  } catch (e) { setError(e.message); } finally { setBusy(false); }
                }}>
                  {p.members.map((m) => <option key={m.userId} value={m.userId}>{m.name}{m.userId === p.ownerId ? " · Admin" : ""}</option>)}
                </select>
              </label>}
              {admin && s?.status === "voting" && <Button disabled={busy || !s.tasks.length} onClick={() => {
                if (window.confirm("¿Reemplazar y entregar las valoraciones de todo el equipo con respuestas sintéticas?"))
                  run("syntheticRatings", {}, "Respuestas sintéticas completas. Ya puedes generar la asignación.");
              }}>Generar respuestas sintéticas</Button>}
              <Button disabled={busy} onClick={async () => {
                if (!window.confirm("¿Reiniciar la demostración? Se reemplazarán los cambios locales por los datos sintéticos iniciales.")) return;
                setBusy(true);
                try {
                  const r = await api("/demo/reset", {});
                  setProjects([]); setSelected(null); setSprintId(null); setModal(null);
                  setView("project"); setTab("assignment"); setError(""); setUser(r.user);
                } catch (e) { setError(e.message); } finally { setBusy(false); }
              }}>Reiniciar demo</Button>
            </div>
          </section>
        )}
        {error && (
          <div className="error-banner" role="alert">
            <CircleAlert size={18} />
            <span>{error}</span>
            <button
              className="icon-btn"
              aria-label="Cerrar error"
              onClick={() => setError("")}
            >
              <X size={16} />
            </button>
          </div>
        )}
        {notice && (
          <div className="toast" role="status">
            <CheckCircle2 size={18} />
            {notice}
          </div>
        )}
        {view === "projects" || !p ? (
          <section className="page projects-page">
            <div className="page-title">
              <div>
                <h1>Mis proyectos</h1>
                <p>Un lugar para construir lo que viene.</p>
              </div>
              <Button
                className="primary"
                icon={Plus}
                onClick={() => setModal({ type: "project" })}
              >
                Crear proyecto
              </Button>
            </div>
            {loading ? (
              <p>Cargando proyectos…</p>
            ) : !projects.length ? (
              <Empty
                title="Tu equipo empieza con una idea"
                action={
                  <Button
                    className="primary"
                    icon={Plus}
                    onClick={() => setModal({ type: "project" })}
                  >
                    Crear mi primer proyecto
                  </Button>
                }
              >
                Crea un proyecto de programación, invita a tu equipo y prepara
                su primer sprint.
              </Empty>
            ) : (
              <div className="project-list">
                {projects.map((project, i) => (
                  <button
                    key={project.id}
                    onClick={() => chooseProject(project.id)}
                  >
                    <span
                      className="project-emblem"
                      style={{
                        color: colors[i % colors.length],
                        background: `${colors[i % colors.length]}12`,
                      }}
                    >
                      <BookOpen size={24} />
                    </span>
                    <span>
                      <strong>{project.name}</strong>
                      <small>
                        {project.description ||
                          "Tu próximo proyecto de programación."}
                      </small>
                    </span>
                    <span className="project-meta">
                      {project.members.length} integrantes
                      <br />
                      {project.sprints.length} sprints
                    </span>
                    <ChevronRight size={20} />
                  </button>
                ))}
              </div>
            )}
          </section>
        ) : view === "mine" ? (
          <section className="page">
            <div className="page-title">
              <div>
                <h1>Mis tareas</h1>
                <p>Tu parte del próximo gran avance.</p>
              </div>
            </div>
            <div className="my-tasks">
              {projects.flatMap((project) =>
                project.sprints.flatMap((sprint) =>
                  sprint.tasks
                    .filter((t) => t.assigneeId === user.id)
                    .map((task) => (
                      <button
                        key={task.id}
                        onClick={() => {
                          chooseProject(project.id);
                          setSprintId(sprint.id);
                          setTab("board");
                        }}
                      >
                        <span className={`task-state ${task.status}`}>
                          <Circle size={16} />
                        </span>
                        <div>
                          <strong>{task.title}</strong>
                          <small>
                            {project.name} / {sprint.name}
                          </small>
                        </div>
                        <span>{h(task.effort)} h</span>
                        <span className="state-text">
                          {stateNames[task.status]}
                        </span>
                        <ChevronRight size={16} />
                      </button>
                    )),
                ),
              )}
              {!projects.some((p) =>
                p.sprints.some((s) =>
                  s.tasks.some((t) => t.assigneeId === user.id),
                ),
              ) && (
                <Empty icon={ListTodo} title="Todo listo para tu próxima tarea">
                  Tus tareas aparecerán aquí cuando se confirme la asignación de
                  un sprint.
                </Empty>
              )}
            </div>
          </section>
        ) : (
          <section className="page">
            <div className="project-heading">
              <div className="project-context">
                <span className="project-mini">
                  <BookOpen size={18} />
                </span>
                <strong>{p.name}</strong>
                <button
                  className="subtle-link"
                  onClick={() => setModal({ type: "sprints" })}
                >
                  Ver sprints <ChevronDown size={14} />
                </button>
              </div>
              <div className="project-actions">
                <div className="avatar-stack">
                  {p.members.slice(0, 4).map((m, i) => (
                    <Avatar key={m.userId} name={m.name} index={i} size="sm" />
                  ))}
                </div>
                <Button icon={Users} onClick={() => setModal({ type: "team" })}>
                  Equipo
                </Button>
                {admin && (
                  <Button
                    icon={Plus}
                    onClick={() => setModal({ type: "invite" })}
                  >
                    {STATIC_DEMO ? "Añadir integrante" : "Invitar"}
                  </Button>
                )}
              </div>
            </div>
            {!s ? (
              <Empty
                title="Dale un objetivo a tu primer sprint"
                action={
                  admin && (
                    <Button
                      className="primary"
                      icon={Plus}
                      onClick={() => setModal({ type: "sprint" })}
                    >
                      Crear sprint
                    </Button>
                  )
                }
              >
                Prepara las tareas que el equipo resolverá en su siguiente
                iteración.
              </Empty>
            ) : (
              <>
                <div className="sprint-heading">
                  <div>
                    <div className="sprint-meta">
                      <span>
                        Sprint{" "}
                        {String(p.sprints.indexOf(s) + 1).padStart(2, "0")}
                      </span>
                      <span className="meta-divider" />
                      <Phase status={s.status} />
                    </div>
                    <h1>{s.name}</h1>
                    <p>{s.objective}</p>
                    <div className="sprint-date">
                      <CalendarDays size={15} />
                      {s.startDate || s.endDate
                        ? `${date(s.startDate)} – ${date(s.endDate)}`
                        : "Fechas por definir"}
                    </div>
                  </div>
                  <div className="sprint-actions">
                    {admin &&
                      ["draft", "voting", "review"].includes(s.status) && (
                        <Button
                          className="primary"
                          icon={Plus}
                          onClick={() => setModal({ type: "task" })}
                        >
                          Añadir tarea
                        </Button>
                      )}
                    {admin && (
                      <button
                        className="icon-btn more-btn"
                        onClick={() => setModal({ type: "sprintActions" })}
                        aria-label="Opciones del sprint"
                      >
                        <MoreHorizontal size={21} />
                      </button>
                    )}
                  </div>
                </div>
                <div
                  className="tabs"
                  role="tablist"
                  aria-label="Vistas del sprint"
                >
                  {tabs.map(([key, name, Icon]) => (
                    <button
                      key={key}
                      role="tab"
                      aria-selected={tab === key}
                      className={tab === key ? "active" : ""}
                      onClick={() => {
                        setTab(key);
                        setSearch("");
                      }}
                    >
                      <Icon size={17} />
                      {name}
                      {key === "tasks" && <span>{s.tasks.length}</span>}
                      {key === "poll" &&
                        s.progress.some(
                          (m) => m.userId === user.id && !m.submitted,
                        ) && <i />}
                    </button>
                  ))}
                </div>
                {tab === "tasks" && (
                  <div className="content-grid">
                    <div className="tasks-main">
                      {s.status === "draft" && s.tasks.length > 0 && (
                        <div className="poll-banner">
                          <span className="banner-icon">
                            <Users size={22} />
                          </span>
                          <div>
                            <strong>
                              El trabajo está preparado. Escuchemos al equipo.
                            </strong>
                            <p>
                              Revisa el alcance y la capacidad antes de abrir la
                              encuesta.
                            </p>
                          </div>
                          {admin && (
                            <button
                              disabled={busy}
                              onClick={async () => {
                                try {
                                  await action(
                                    "openPoll",
                                    {},
                                    "Encuesta abierta.",
                                  );
                                  setTab("poll");
                                } catch {}
                              }}
                            >
                              Abrir encuesta
                              <ChevronRight size={16} />
                            </button>
                          )}
                        </div>
                      )}
                      {s.status === "voting" && (
                        <div
                          className={`poll-banner ${allDone ? "ready" : ""}`}
                        >
                          <span className="banner-icon">
                            {allDone ? (
                              <CheckCircle2 size={22} />
                            ) : (
                              <Users size={22} />
                            )}
                          </span>
                          <div>
                            <strong>
                              {allDone
                                ? "Tu equipo ya tiene voz. Ahora, encuentra el equilibrio."
                                : "Escucha a tu equipo antes de repartir."}
                            </strong>
                            <p>
                              {done} de {s.participants.length} integrantes
                              entregaron su encuesta.
                            </p>
                          </div>
                          <button
                            onClick={() =>
                              setTab(allDone ? "assignment" : "poll")
                            }
                          >
                            {allDone ? "Ver asignación" : "Ir a encuesta"}
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      )}
                      <div className="list-toolbar">
                        <h2>
                          Trabajo del sprint <span>{s.tasks.length}</span>
                        </h2>
                        <label className="search">
                          <Search size={16} />
                          <input
                            aria-label="Buscar tareas"
                            placeholder="Buscar tarea…"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                          />
                        </label>
                      </div>
                      <div className="task-table">
                        <div className="table-head">
                          <span>Tarea</span>
                          <span>Etiquetas</span>
                          <span>Esfuerzo</span>
                          <span />
                        </div>
                        {selectedTasks.map((task) => (
                          <button
                            className="task-row"
                            key={task.id}
                            onClick={() => setModal({ type: "task", task })}
                          >
                            <div className="task-name">
                              <span className={`task-state ${task.status}`}>
                                <Circle size={17} />
                              </span>
                              <div>
                                <small>{task.code}</small>
                                <strong>{task.title}</strong>
                              </div>
                            </div>
                            <div className="task-labels">
                              {p.labels
                                .filter((l) => task.labelIds.includes(l.id))
                                .map((l) => (
                                  <Badge key={l.id} label={l} />
                                ))}
                            </div>
                            <span className="effort">
                              <Clock3 size={14} />
                              {h(task.effort)} h
                            </span>
                            <MoreHorizontal size={16} />
                          </button>
                        ))}
                        {!selectedTasks.length && (
                          <Empty
                            icon={ListTodo}
                            title={
                              search
                                ? "No encontramos esa tarea"
                                : "Un sprint empieza con su primera tarea"
                            }
                          >
                            {search
                              ? "Prueba con otro título o etiqueta."
                              : "Añade un título, describe el alcance y estima el esfuerzo."}
                          </Empty>
                        )}
                        <div className="table-total">
                          <span>
                            {plural(
                              s.tasks.length,
                              "tarea planificada",
                              "tareas planificadas",
                            )}
                          </span>
                          <strong>{h(effort)} h de esfuerzo total</strong>
                        </div>
                      </div>
                      {admin &&
                        ["draft", "voting", "review"].includes(s.status) && (
                          <button
                            className="add-task-line"
                            onClick={() => setModal({ type: "task" })}
                          >
                            <Plus size={17} />
                            Añadir una tarea al sprint
                          </button>
                        )}
                    </div>
                    <aside className="sprint-aside">
                      <div className="aside-title">
                        <h2>El sprint, de un vistazo</h2>
                        <Target size={18} />
                      </div>
                      <div className="scope">
                        <div>
                          <span>Esfuerzo planificado</span>
                          <strong>
                            {h(effort)} <small>/ {h(capacity)} h</small>
                          </strong>
                        </div>
                        <div
                          className={`capacity-track ${effort > capacity ? "over" : ""}`}
                        >
                          <i
                            style={{
                              width: `${Math.min(100, capacity ? (effort / capacity) * 100 : 0)}%`,
                            }}
                          />
                        </div>
                        <p>
                          {effort > capacity
                            ? "El alcance supera las horas disponibles."
                            : `${h(Math.max(0, capacity - effort))} h disponibles en el equipo`}
                        </p>
                      </div>
                      <div className="aside-section">
                        <div className="section-line">
                          <h3>Participantes</h3>
                          <span>{s.participants.length}</span>
                        </div>
                        {s.participants.map((m, i) => {
                          const member = p.members.find(
                              (u) => u.userId === m.userId,
                            ),
                            progress = s.progress.find(
                              (r) => r.userId === m.userId,
                            );
                          return (
                            <div className="member-line" key={m.userId}>
                              <Avatar
                                name={member.name}
                                index={p.members.indexOf(member)}
                              />
                              <div>
                                <strong>{member.name}</strong>
                                <small>{h(m.capacity)} h disponibles</small>
                              </div>
                              {progress?.submitted ? (
                                <CheckCircle2
                                  size={17}
                                  className="green"
                                  aria-label="Encuesta entregada"
                                />
                              ) : (
                                <Clock3
                                  size={17}
                                  className="muted"
                                  aria-label="Encuesta pendiente"
                                />
                              )}
                            </div>
                          );
                        })}
                        {admin &&
                          ["draft", "voting", "review"].includes(s.status) && (
                            <button
                              className="text-button"
                              onClick={() => setModal({ type: "team" })}
                            >
                              <SlidersHorizontal size={15} />
                              Ajustar capacidad
                            </button>
                          )}
                      </div>
                      <div className="assignment-note">
                        <span>
                          <Sparkles size={17} />
                          El mejor encaje, en conjunto
                        </span>
                        <p>
                          60 % interés y 40 % facilidad, respetando el tiempo de
                          cada persona.
                        </p>
                        <button onClick={() => setModal({ type: "formula" })}>
                          Conocer el criterio
                        </button>
                      </div>
                    </aside>
                  </div>
                )}
                {tab === "poll" && (
                  <PollView
                    key={s.id}
                    sprint={s}
                    project={p}
                    user={user}
                    action={action}
                    busy={busy}
                  />
                )}
                {tab === "assignment" && (
                  <AssignmentView
                    sprint={s}
                    project={p}
                    admin={admin}
                    user={user}
                    busy={busy}
                    allDone={allDone}
                    onGenerate={() =>
                      run(
                        "generate",
                        {},
                        "La propuesta de asignación está lista.",
                      )
                    }
                    onConfirm={() =>
                      run(
                        "confirm",
                        {},
                        "Distribución confirmada. El sprint está en curso.",
                      )
                    }
                    onExplain={(row) => setModal({ type: "explain", row })}
                    onPoll={() => setTab("poll")}
                  />
                )}
                {tab === "board" && (
                  <Board
                    sprint={s}
                    project={p}
                    user={user}
                    admin={admin}
                    busy={busy}
                    onChange={(taskId, status) =>
                      run(
                        "taskStatus",
                        { taskId, status },
                        "Estado actualizado.",
                      )
                    }
                    onAssign={() => setTab("assignment")}
                  />
                )}
                <footer className="page-footer">
                  <span>
                    <ShieldCheck size={14} />
                    Cada tarea cuenta. Cada persona también.
                  </span>
                  <button onClick={() => setModal({ type: "formula" })}>
                    Acerca del algoritmo
                  </button>
                </footer>
              </>
            )}
          </section>
        )}
      </main>
      {modal && (
        <Modal
          title={
            modal.type === "project"
              ? "Crear proyecto"
              : modal.type === "sprint"
                ? "Crear sprint"
                : modal.type === "task"
                  ? modal.task
                    ? modal.task.code
                    : "Nueva tarea"
                  : modal.type === "team"
                    ? "Equipo y capacidad"
                    : modal.type === "invite"
                      ? STATIC_DEMO ? "Añadir integrante de ejemplo" : "Invitar al proyecto"
                      : modal.type === "formula"
                        ? "Ayuda de SprintMatch"
                        : modal.type === "explain"
                          ? "Por qué esta combinación"
                          : modal.type === "accept"
                            ? "Te invitaron a construir en equipo"
                            : modal.type === "sprints"
                              ? "Sprints del proyecto"
                              : "Opciones del sprint"
          }
          onClose={() => setModal(null)}
          wide={["team", "task", "formula"].includes(modal.type)}
        >
          {modal.type === "project" && (
            <ProjectForm
              onSubmit={async (body) => {
                const r = await api("/projects", body);
                setProjects((ps) => [...ps, r.project]);
                setSelected(r.project.id);
                setSprintId(null);
                setView("project");
                setModal(null);
                setNotice("Proyecto creado. Invita a tu equipo.");
              }}
            />
          )}
          {modal.type === "sprint" && (
            <SprintForm
              onSubmit={async (body) => {
                await action("createSprint", body, "Sprint creado.");
                setTab("tasks");
                setModal(null);
              }}
            />
          )}
          {modal.type === "task" && (
            <TaskForm
              project={p}
              task={modal.task}
              canEdit={
                admin && ["draft", "voting", "review"].includes(s.status)
              }
              onSave={async (body) => {
                await action("saveTask", body, "Tarea guardada.");
                setModal(null);
              }}
              onLabel={(body) => action("label", body)}
              onDelete={async () => {
                await action(
                  "deleteTask",
                  { taskId: modal.task.id },
                  "Tarea eliminada.",
                );
                setModal(null);
              }}
            />
          )}
          {modal.type === "team" && (
            <TeamForm
              project={p}
              sprint={s}
              canEdit={
                admin && s && ["draft", "voting", "review"].includes(s.status)
              }
              onSubmit={async (participants) => {
                await action(
                  "participants",
                  { participants },
                  "Capacidades actualizadas.",
                );
                setModal(null);
              }}
            />
          )}
          {modal.type === "invite" && STATIC_DEMO && (
            <FormWrapper submitText="Añadir integrante" onSubmit={async (e) => {
              await action("addDemoMember", { name: new FormData(e.target).get("name") }, "Integrante sintético añadido. Inclúyelo desde Equipo para participar en el sprint.");
              setModal(null);
            }}>
              <p>Este integrante será ficticio. Usa «Ver como» para simular sus evaluaciones. Las invitaciones entre computadoras requieren la versión con servidor.</p>
              <Field label="Nombre del integrante ficticio"><input name="name" required maxLength={80} placeholder="Ej. Sofía Vargas" /></Field>
            </FormWrapper>
          )}
          {modal.type === "invite" && !STATIC_DEMO && (
            <Invite
              project={p}
              onGenerate={() => action("invite")}
              onRevoke={() =>
                action("revokeInvites", {}, "Enlaces anteriores revocados.")
              }
            />
          )}
          {modal.type === "formula" && <Formula />}
          {modal.type === "explain" && (
            <Explanation row={modal.row} project={p} sprint={s} />
          )}
          {modal.type === "sprints" && (
            <div className="modal-body sprint-list">
              {p.sprints.map((sp, i) => (
                <button
                  key={sp.id}
                  onClick={() => {
                    setSprintId(sp.id);
                    setTab("tasks");
                    setModal(null);
                  }}
                >
                  <span>
                    <small>Sprint {String(i + 1).padStart(2, "0")}</small>
                    <strong>{sp.name}</strong>
                    <small>
                      {date(sp.startDate)} – {date(sp.endDate)}
                    </small>
                  </span>
                  <Phase status={sp.status} />
                </button>
              ))}
              {admin && (
                <Button
                  className="primary"
                  icon={Plus}
                  onClick={() => setModal({ type: "sprint" })}
                >
                  Crear sprint
                </Button>
              )}
            </div>
          )}
          {modal.type === "sprintActions" && (
            <div className="modal-body action-list">
              <p>
                Estado actual: <strong>{phaseNames[s.status]}</strong>
              </p>
              {s.status === "draft" && (
                <Button
                  className="primary"
                  icon={Users}
                  disabled={busy}
                  onClick={async () => {
                    try {
                      await action(
                        "openPoll",
                        {},
                        "Encuesta abierta para el equipo.",
                      );
                      setModal(null);
                      setTab("poll");
                    } catch {}
                  }}
                >
                  Abrir encuesta
                </Button>
              )}
              {["voting", "review"].includes(s.status) && (
                <>
                  <p>
                    Volver a preparación permite revisar el alcance. Se
                    descartará la propuesta sin confirmar.
                  </p>
                  <Button
                    disabled={busy}
                    onClick={async () => {
                      try {
                        await action("reopen");
                        setModal(null);
                      } catch {}
                    }}
                  >
                    Volver a preparación
                  </Button>
                </>
              )}
              {s.status === "active" && (
                <>
                  <p>
                    Podrás cerrar el sprint cuando todas las tareas estén
                    terminadas.
                  </p>
                  <Button
                    disabled={busy || s.tasks.some((t) => t.status !== "done")}
                    onClick={async () => {
                      try {
                        await action(
                          "close",
                          {},
                          "Sprint cerrado. ¡Buen trabajo, equipo!",
                        );
                        setModal(null);
                      } catch {}
                    }}
                  >
                    Cerrar sprint
                  </Button>
                </>
              )}
              <Button icon={Plus} onClick={() => setModal({ type: "sprint" })}>
                Crear otro sprint
              </Button>
            </div>
          )}
          {modal.type === "accept" && (
            <div className="modal-body">
              <span className="invitation-icon">
                <Users size={28} />
              </span>
              <h3>{modal.name}</h3>
              <p>{modal.description}</p>
              <p>
                Al aceptar, podrás consultar el proyecto y participar en sus
                próximos sprints.
              </p>
              <Button
                className="primary full"
                onClick={async () => {
                  try {
                    const r = await api(
                      `/invitations/${modal.token}/accept`,
                      {},
                    );
                    setInvite(null);
                    history.replaceState(null, "", location.pathname);
                    await load();
                    setSelected(r.projectId);
                    setSprintId(null);
                    setView("project");
                    setModal(null);
                    setNotice("Ya formas parte del proyecto.");
                  } catch (e) {
                    setError(e.message);
                  }
                }}
              >
                {modal.member ? "Abrir proyecto" : "Aceptar invitación"}
              </Button>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

function FormWrapper({
  onSubmit,
  children,
  submitText = "Guardar",
  footer,
  initialError = "",
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(initialError);
  return (
    <form
      className="modal-body"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          await onSubmit(e);
        } catch (e) {
          setError(e.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-footer">
        {footer}
        <Button className="primary" disabled={busy}>
          {busy ? "Guardando…" : submitText}
        </Button>
      </div>
    </form>
  );
}
function ProjectForm({ onSubmit }) {
  return (
    <FormWrapper
      onSubmit={(e) => onSubmit(Object.fromEntries(new FormData(e.target)))}
      submitText="Crear proyecto"
    >
      <p>Reúne a tu equipo alrededor de una idea.</p>
      <Field label="Nombre del proyecto">
        <input
          name="name"
          required
          maxLength={200}
          placeholder="Por ejemplo, Biblioteca digital"
        />
      </Field>
      <Field label="Descripción">
        <textarea
          name="description"
          rows={3}
          maxLength={4000}
          placeholder="¿Qué quieren construir juntos?"
        />
      </Field>
    </FormWrapper>
  );
}
function SprintForm({ onSubmit }) {
  return (
    <FormWrapper
      onSubmit={(e) => onSubmit(Object.fromEntries(new FormData(e.target)))}
      submitText="Crear sprint"
    >
      <Field label="Nombre del sprint">
        <input
          name="name"
          required
          maxLength={200}
          placeholder="Por ejemplo, Autenticación y perfiles"
        />
      </Field>
      <Field label="Objetivo">
        <textarea
          name="objective"
          required
          maxLength={2000}
          rows={3}
          placeholder="¿Qué debe lograr el equipo al terminar?"
        />
      </Field>
      <div className="form-grid">
        <Field label="Inicio">
          <input type="date" name="startDate" />
        </Field>
        <Field label="Fin">
          <input type="date" name="endDate" />
        </Field>
      </div>
      <p className="field-note">
        Los integrantes del proyecto se incluirán inicialmente. Después puedes
        ajustar participantes y capacidad.
      </p>
    </FormWrapper>
  );
}
function TaskForm({ project, task, canEdit, onSave, onLabel, onDelete }) {
  const [labels, setLabels] = useState(task?.labelIds || []),
    [creatingLabel, setCreatingLabel] = useState(false),
    [labelName, setLabelName] = useState(""),
    [color, setColor] = useState(colors[0]),
    [labelError, setLabelError] = useState(""),
    [deleteConfirm, setDeleteConfirm] = useState(false);
  return (
    <FormWrapper
      onSubmit={(e) => {
        const body = Object.fromEntries(new FormData(e.target));
        return onSave({
          ...body,
          effort: Number(body.effort),
          labelIds: labels,
          taskId: task?.id,
        });
      }}
      submitText="Guardar tarea"
      footer={
        task &&
        canEdit && (
          <button
            type="button"
            className="text-danger"
            onClick={() => setDeleteConfirm(true)}
          >
            <Trash2 size={15} />
            Eliminar
          </button>
        )
      }
    >
      <Field label="Título">
        <input
          name="title"
          required
          defaultValue={task?.title}
          maxLength={200}
          readOnly={!canEdit}
          placeholder="¿Qué hay que construir?"
        />
      </Field>
      <Field label="Descripción y alcance">
        <textarea
          name="description"
          required
          defaultValue={task?.description}
          rows={5}
          maxLength={10000}
          readOnly={!canEdit}
          placeholder="Describe el resultado esperado y cómo saber que está terminado."
        />
      </Field>
      <Field
        label="Esfuerzo estimado (horas)"
        help="Estimación común del equipo, independiente de la dificultad personal."
      >
        <input
          type="number"
          name="effort"
          min="0.5"
          max="500"
          step="0.5"
          required
          defaultValue={task?.effort || 4}
          readOnly={!canEdit}
        />
      </Field>
      <div className="field">
        <span>Etiquetas</span>
        <div className="label-picker">
          {project.labels.map((label) => (
            <button
              type="button"
              key={label.id}
              disabled={!canEdit}
              className={labels.includes(label.id) ? "chosen" : ""}
              onClick={() =>
                setLabels((ls) =>
                  ls.includes(label.id)
                    ? ls.filter((l) => l !== label.id)
                    : [...ls, label.id],
                )
              }
            >
              <Badge label={label} />
              {labels.includes(label.id) && <Check size={13} />}
            </button>
          ))}
          {canEdit && (
            <button
              type="button"
              className="text-button"
              onClick={() => setCreatingLabel(!creatingLabel)}
            >
              <Plus size={14} />
              Crear etiqueta
            </button>
          )}
        </div>
      </div>
      {creatingLabel && (
        <div className="inline-label">
          <input
            aria-label="Nombre de etiqueta"
            placeholder="Nombre de etiqueta"
            maxLength={30}
            value={labelName}
            onChange={(e) => setLabelName(e.target.value)}
          />
          <input
            aria-label="Color de etiqueta"
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
          />
          <Button
            type="button"
            onClick={async () => {
              try {
                const r = await onLabel({ name: labelName, color });
                const l = r.project.labels.at(-1);
                setLabels((ls) => [...ls, l.id]);
                setCreatingLabel(false);
                setLabelName("");
              } catch (e) {
                setLabelError(e.message);
              }
            }}
          >
            Crear
          </Button>
          {labelError && <p className="form-error">{labelError}</p>}
        </div>
      )}
      {task && canEdit && (
        <p className="edit-warning">
          <CircleAlert size={16} />
          Cambiar el título, la descripción o el esfuerzo exigirá volver a
          evaluar esta tarea.
        </p>
      )}
      {!canEdit && (
        <p>
          Consulta de tarea. El alcance queda bloqueado durante la ejecución.
        </p>
      )}
      {deleteConfirm && (
        <div className="delete-confirm">
          <p>
            ¿Eliminar esta tarea del sprint? Se descartará la propuesta de
            asignación.
          </p>
          <Button type="button" className="danger" onClick={onDelete}>
            Sí, eliminar tarea
          </Button>
          <Button type="button" onClick={() => setDeleteConfirm(false)}>
            Conservar
          </Button>
        </div>
      )}
      {!canEdit && <style>{".modal .form-footer{display:none}"}</style>}
    </FormWrapper>
  );
}
function TeamForm({ project, sprint, canEdit, onSubmit }) {
  const [members, setMembers] = useState(sprint?.participants || []);
  function update(uid, key, value) {
    setMembers((ms) =>
      ms.map((m) => (m.userId === uid ? { ...m, [key]: Number(value) } : m)),
    );
  }
  return (
    <FormWrapper
      onSubmit={() => onSubmit(members)}
      submitText="Guardar capacidad"
    >
      <p>Define cuánto trabajo puede asumir cada persona en este sprint.</p>
      <div className="capacity-head">
        <span>Participante</span>
        <span>Horas</span>
        <span>Máx. tareas</span>
      </div>
      {project.members.map((m, i) => {
        const participant = members.find((x) => x.userId === m.userId);
        return (
          <div className="capacity-row" key={m.userId}>
            <label>
              <input
                type="checkbox"
                disabled={!canEdit}
                checked={!!participant}
                onChange={(e) =>
                  setMembers((ms) =>
                    e.target.checked
                      ? [...ms, { userId: m.userId, capacity: 16, maxTasks: 4 }]
                      : ms.filter((x) => x.userId !== m.userId),
                  )
                }
              />
              <Avatar name={m.name} index={i} />
              <span>
                <strong>{m.name}</strong>
                <small>
                  {m.role === "admin" ? "Administrador" : "Miembro"}
                </small>
              </span>
            </label>
            <input
              aria-label={`Horas disponibles de ${m.name}`}
              type="number"
              min="0.5"
              max="500"
              step="0.5"
              disabled={!canEdit || !participant}
              value={participant?.capacity ?? ""}
              onChange={(e) => update(m.userId, "capacity", e.target.value)}
              required={!!participant}
            />
            <input
              aria-label={`Máximo de tareas de ${m.name}`}
              type="number"
              min="1"
              max="100"
              disabled={!canEdit || !participant}
              value={participant?.maxTasks ?? ""}
              onChange={(e) => update(m.userId, "maxTasks", e.target.value)}
              required={!!participant}
            />
          </div>
        );
      })}
      {!canEdit && (
        <>
          <p>La capacidad se configura durante la preparación o la encuesta.</p>
          <style>{".modal .form-footer{display:none}"}</style>
        </>
      )}
    </FormWrapper>
  );
}
function Invite({ onGenerate, onRevoke }) {
  const [link, setLink] = useState(""),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  return (
    <div className="modal-body">
      <span className="invitation-icon">
        <Link2 size={27} />
      </span>
      <h3>El próximo integrante está a un enlace.</h3>
      <p>
        Comparte una invitación. Quien la reciba debe iniciar sesión para unirse
        como miembro. El enlace vence en 7 días.
      </p>
      {!link ? (
        <Button
          className="primary full"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              const r = await onGenerate();
              setLink(`${location.origin}/?invite=${r.token}`);
            } catch {
            } finally {
              setBusy(false);
            }
          }}
        >
          Generar enlace de invitación
        </Button>
      ) : (
        <>
          <label className="field">
            <span>Enlace para compartir</span>
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
          </label>
          <Button
            className="primary full"
            icon={Copy}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(link);
                setMessage("Enlace copiado.");
              } catch {
                setMessage("Selecciona el enlace y cópialo con Ctrl+C.");
              }
            }}
          >
            Copiar enlace
          </Button>
        </>
      )}
      <p className="field-note">
        Para abrirlo en otra computadora, el servidor debe estar alojado o
        accesible en la red; localhost solo funciona en esta computadora.
      </p>
      <button
        className="text-danger"
        onClick={async () => {
          try {
            await onRevoke();
            setLink("");
            setMessage("Se revocaron todos los enlaces anteriores.");
          } catch {}
        }}
      >
        Revocar invitaciones anteriores
      </button>
      {message && (
        <p role="status" className="green">
          {message}
        </p>
      )}
    </div>
  );
}
function Formula() {
  const [page, setPage] = useState("process");
  const pages = [
    ["process", "Asignar tareas"],
    ["affinity", "Afinidad y horas"],
    ["model", "Modelo de asignación"],
  ];
  return (
    <div className="modal-body formula help-guide">
      <p className="help-intro">
        Distribuye las tareas de un sprint según las preferencias del equipo y
        su tiempo disponible. Primero preparas el trabajo, después recoges las
        evaluaciones y finalmente revisas y confirmas el reparto.
      </p>
      <nav className="help-nav" aria-label="Secciones de ayuda">
        {pages.map(([key, label]) => (
          <button key={key} id={`help-tab-${key}`} type="button"
            aria-pressed={page === key} aria-controls="help-content"
            onClick={() => setPage(key)}>{label}</button>
        ))}
      </nav>
      <section id="help-content" className="help-content"
        aria-labelledby={`help-tab-${page}`}>
        {page === "process" && <>
          <h3>Del proyecto al tablero</h3>
          <ol className="help-steps">
            <li><strong>Prepara el proyecto y el sprint.</strong>
              <p>Crea un proyecto e incorpora a sus integrantes. En «Ver sprints»
                puedes crear un sprint con objetivo y fechas.</p></li>
            <li><strong>Registra el trabajo en «Tareas».</strong>
              <p>Usa «Añadir tarea» para escribir título, descripción, etiquetas
                y esfuerzo estimado en horas. Describe qué debe cumplirse para
                considerar terminada cada tarea.</p></li>
            <li><strong>Configura la disponibilidad en «Equipo».</strong>
              <p>Selecciona los participantes y establece sus horas disponibles
                y su máximo de tareas para este sprint. Una persona puede recibir
                varias tareas dentro de ambos límites.</p></li>
            <li><strong>Abre la encuesta.</strong>
              <p>En «Opciones del sprint» (tres puntos), pulsa «Abrir encuesta».
                Cada participante debe evaluar todas las tareas.</p></li>
            <li><strong>Evalúa y entrega tus respuestas.</strong>
              <p>En «Encuesta», califica dificultad e interés del 1 al 5.
                Pulsa «Guardar y continuar» en cada tarea y «Guardar evaluación»
                en la última. Después pulsa «Entregar respuestas».</p></li>
            <li><strong>Genera la propuesta en «Asignación».</strong>
              <p>Cuando todos hayan entregado evaluaciones vigentes, el
                administrador pulsa «Generar asignación». El cálculo combina
                afinidades y capacidades para repartir el sprint completo.</p></li>
            <li><strong>Revisa y confirma la distribución.</strong>
              <p>Selecciona una tarea para consultar su afinidad y revisa las
                horas por integrante. «Confirmar distribución» guarda los
                responsables e inicia el sprint.</p></li>
            <li><strong>Actualiza el «Tablero».</strong>
              <p>Cambia el selector de cada tarea entre Pendiente, En progreso,
                En revisión y Terminada. El responsable y el administrador pueden
                actualizarla. Las horas no la completan automáticamente. Cuando
                todas estén terminadas, el administrador puede cerrar el sprint
                desde «Opciones del sprint».</p></li>
          </ol>
          {STATIC_DEMO && <aside className="help-note">
            <strong>Cómo recorrer la demostración</strong>
            <p>«Reiniciar demo» recupera cuatro estudiantes ficticios y ocho
              tareas con encuestas ya entregadas. Puedes comenzar en «Asignación».
              Para mostrar la encuesta, elige un estudiante en «Ver como» antes
              de generar el reparto. Alex es el administrador.</p>
            <p>«Generar respuestas sintéticas» reemplaza las valoraciones de
              todos por otras de ejemplo. Los resultados pueden cambiar.
              Los cambios de la demo se guardan solo en este navegador.</p>
          </aside>}
          <p className="help-note">Si cambia el título, la descripción o el
            esfuerzo de una tarea, debe volver a evaluarse. La aplicación bloquea
            el cálculo mientras falten respuestas vigentes y entregadas.</p>
        </>}
        {page === "affinity" && <>
          <h3>Dos respuestas se convierten en una afinidad</h3>
          <p>El interés va de 1 (nada de interés) a 5 (mucho interés). La
            dificultad va de 1 (muy fácil) a 5 (muy difícil). Una dificultad
            menor aporta más puntos de facilidad.</p>
          <div className="weight-bar"><span>60 % interés</span><span>40 % facilidad</span></div>
          <div className="formula-code">
            Afinidad = 15 × (interés − 1)<br />+ 10 × (5 − dificultad)
          </div>
          <p>El interés aporta hasta 60 puntos y la facilidad hasta 40.
            La afinidad de cada combinación persona–tarea queda entre 0 y 100;
            representa sus respuestas, no una probabilidad de éxito ni una
            medición automática de sus habilidades.</p>
          <h3>Ejemplo: Alex y el diseño del registro</h3>
          <p>Alex declara interés 5 y dificultad 2:</p>
          <div className="formula-code">
            15 × (5 − 1) + 10 × (5 − 2)<br />= 60 + 30 = <strong>90 puntos</strong>
          </div>
          <h3>Las horas controlan la carga</h3>
          <p>El esfuerzo es la duración estimada de una tarea; la capacidad es
            el tiempo que puede dedicar una persona durante todo el sprint.
            Ambos se configuran en incrementos de media hora.</p>
          <div className="formula-code">Horas asignadas ≤ Horas disponibles</div>
          <p>Valentina dispone de 14 horas. Una API de 8 horas y un perfil de
            5 suman 13: esa carga cabe. Otra tarea de 4 llevaría el total a 17
            y esa combinación se rechaza, aunque su afinidad sea alta.</p>
          <p>El esfuerzo no multiplica la afinidad ni cambia según quién recibe
            la tarea. Tampoco funciona como cronómetro: las tareas se marcan
            terminadas después de comprobar lo solicitado en su descripción.</p>
        </>}
        {page === "model" && <>
          <h3>Asignación con capacidad</h3>
          <p>Para cuatro estudiantes y ocho tareas se calculan 32 afinidades:
            una por cada combinación. El modelo decide quién recibe cada tarea
            buscando la mayor suma de afinidades para todo el equipo.</p>
          <p>Cada decisión es binaria: x[i,j] vale 1 si la persona i recibe la
            tarea j, y 0 si no la recibe. A[i,j] es su afinidad.</p>
          <div className="formula-code">Maximizar Z = Σ A[i,j] × x[i,j]</div>
          <p>La distribución debe cumplir estas restricciones:</p>
          <ul className="help-constraints">
            <li>Cada tarea tiene exactamente un responsable y no se divide entre personas.</li>
            <li>La suma de horas por persona no supera su disponibilidad.</li>
            <li>La cantidad de tareas por persona no supera su máximo configurado.</li>
          </ul>
          <h3>Por qué se calcula el sprint completo</h3>
          <p>Una persona puede tener la mayor afinidad para varias tareas y no
            disponer de horas para todas. Elegir al mejor candidato para cada
            tarea por separado puede producir un reparto peor o imposible.</p>
          <p>GLPK resuelve este modelo mediante programación entera mixta.
            Cuando demuestra la mejor afinidad total, una segunda optimización
            intenta reducir la mayor proporción de capacidad utilizada sin
            perder afinidad. No exige las mismas horas para todos.</p>
          <h3>Resultado del ejemplo inicial</h3>
          <div className="help-table-wrap">
            <table className="help-table">
              <caption>Datos sintéticos iniciales de Biblioteca digital</caption>
              <thead><tr><th scope="col">Estudiante</th><th scope="col">Tareas</th><th scope="col">Horas usadas / disponibles</th></tr></thead>
              <tbody>
                <tr><th scope="row">Alex</th><td>2</td><td>12 / 16 h</td></tr>
                <tr><th scope="row">Valentina</th><td>2</td><td>13 / 14 h</td></tr>
                <tr><th scope="row">Diego</th><td>2</td><td>9 / 12 h</td></tr>
                <tr><th scope="row">Camila</th><td>2</td><td>8 / 14 h</td></tr>
              </tbody>
            </table>
          </div>
          <p>Las ocho tareas suman 42 horas. Cada asignación obtiene 90 puntos:
            afinidad total 720 y media 90/100. Estos resultados corresponden a
            los datos iniciales; cambian si editas las entradas.</p>
          <p className="help-note">Si no existe un reparto válido, ajusta el
            alcance, las capacidades o los límites de tareas. Si se encuentra
            una solución válida dentro del límite de cálculo sin demostrar que
            sea la mejor, se indica «optimalidad no demostrada».</p>
        </>}
      </section>
    </div>
  );
}

function PollView({ sprint: s, project: p, user, action, busy }) {
  const [index, setIndex] = useState(0);
  const participant = s.participants.some((m) => m.userId === user.id),
    task = s.tasks[index],
    own = s.ratings[user.id] || {};
  const valid = (t) => own[t.id]?.version === t.version;
  const answered = s.tasks.filter(valid).length,
    submitted = s.submitted[user.id];
  if (s.status === "draft")
    return (
      <Empty icon={Users} title="Primero, prepara el trabajo">
        Cuando el administrador abra la encuesta, cada integrante podrá evaluar
        todas las tareas.
      </Empty>
    );
  if (!participant)
    return (
      <Empty icon={Users} title="No participas en este sprint">
        Puedes consultar su avance. El administrador puede incorporarte antes de
        iniciar el trabajo.
      </Empty>
    );
  if (!task)
    return (
      <Empty title="Todavía no hay tareas">
        Añade las tareas antes de abrir la encuesta.
      </Empty>
    );
  return (
    <div className="poll-layout">
      <aside className="poll-index">
        <div className="poll-progress">
          <div>
            <strong>Tu evaluación</strong>
            <span>
              {answered}/{s.tasks.length}
            </span>
          </div>
          <div className="capacity-track">
            <i style={{ width: `${(answered / s.tasks.length) * 100}%` }} />
          </div>
          <p>
            {submitted
              ? "Encuesta entregada. Gracias por participar."
              : "Tu opinión ayuda a repartir mejor."}
          </p>
        </div>
        {s.tasks.map((t, i) => (
          <button
            key={t.id}
            aria-label={`Evaluar ${t.title}`}
            title={t.title}
            className={index === i ? "active" : ""}
            onClick={() => setIndex(i)}
          >
            {valid(t) ? <CheckCircle2 size={16} /> : <Circle size={16} />}
            <b className="poll-task-number">{i + 1}</b>
            <span>
              <small>{t.code}</small>
              {t.title}
            </span>
          </button>
        ))}
        <p className="private-note">
          <ShieldCheck size={15} />
          Tus respuestas son privadas durante la encuesta.
        </p>
      </aside>
      <div className="poll-content">
        <div className="poll-intro">
          <h2>Tu perspectiva cuenta.</h2>
          <p>Piensa en tu experiencia y en lo que te gustaría construir.</p>
        </div>
        <PollCard
          key={`${task.id}:${task.version}`}
          task={task}
          project={p}
          rating={valid(task) ? own[task.id] : null}
          readOnly={s.status !== "voting"}
          busy={busy}
          onSave={(body) =>
            action("rate", { ...body, taskId: task.id, version: task.version })
          }
          onNext={() => setIndex((i) => Math.min(i + 1, s.tasks.length - 1))}
          last={index === s.tasks.length - 1}
        />
        <div className="poll-submit">
          <span>
            {submitted ? (
              <>
                <CheckCircle2 size={18} />
                Ya entregaste tus respuestas.
              </>
            ) : (
              `${plural(s.tasks.length - answered, "tarea", "tareas")} por evaluar`
            )}
          </span>
          <Button
            className="primary"
            disabled={
              busy ||
              answered !== s.tasks.length ||
              submitted ||
              s.status !== "voting"
            }
            onClick={() =>
              action("submit", {}, "Encuesta entregada.").catch(() => {})
            }
          >
            {submitted ? "Encuesta entregada" : "Entregar respuestas"}
          </Button>
        </div>
      </div>
    </div>
  );
}
function PollCard({
  task,
  project,
  rating,
  readOnly,
  busy,
  onSave,
  onNext,
  last,
}) {
  const [interest, setInterest] = useState(rating?.interest || 0),
    [difficulty, setDifficulty] = useState(rating?.difficulty || 0),
    [saved, setSaved] = useState(!!rating);
  const scale = (label, value, setter, low, high) => (
    <fieldset className="rating-field">
      <legend>{label}</legend>
      <div className="rating-options">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            key={n}
            aria-pressed={value === n}
            aria-label={`${label} ${n} de 5`}
            disabled={readOnly || busy}
            className={value === n ? "selected" : ""}
            onClick={() => {
              setter(n);
              setSaved(false);
            }}
          >
            {n}
            {value === n && <Check size={13} />}
          </button>
        ))}
      </div>
      <div className="scale-ends">
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </fieldset>
  );
  return (
    <section className="poll-card">
      <div className="poll-task-meta">
        <span>{task.code}</span>
        <span>
          <Clock3 size={14} />
          {h(task.effort)} h estimadas
        </span>
      </div>
      <h3>{task.title}</h3>
      <div className="task-labels">
        {project.labels
          .filter((l) => task.labelIds.includes(l.id))
          .map((l) => (
            <Badge key={l.id} label={l} />
          ))}
      </div>
      <p className="task-description">{task.description}</p>
      <div className="rating-area">
        {scale(
          "¿Qué tan complicada te resulta?",
          difficulty,
          setDifficulty,
          "Muy fácil",
          "Muy difícil",
        )}
        {scale(
          "¿Qué tanto te interesa?",
          interest,
          setInterest,
          "Nada de interés",
          "Mucho interés",
        )}
      </div>
      <div className="poll-card-footer">
        <span className={saved ? "green" : "muted"}>
          {saved ? (
            <>
              <CheckCircle2 size={15} />
              Evaluación guardada
            </>
          ) : (
            "Selecciona ambas valoraciones"
          )}
        </span>
        {readOnly ? (
          <Button onClick={onNext} disabled={last}>
            Siguiente tarea
          </Button>
        ) : (
          <Button
            disabled={busy || !interest || !difficulty}
            onClick={async () => {
              try {
                await onSave({ interest, difficulty });
                setSaved(true);
                if (!last) onNext();
              } catch {}
            }}
          >
            {busy
              ? "Guardando…"
              : last
                ? "Guardar evaluación"
                : "Guardar y continuar"}
          </Button>
        )}
      </div>
    </section>
  );
}
function AssignmentView({
  sprint: s,
  project: p,
  admin,
  user,
  busy,
  allDone,
  onGenerate,
  onConfirm,
  onExplain,
  onPoll,
}) {
  const a = s.assignment;
  if (!a)
    return (
      <div className="assignment-start">
        <div className="match-illustration">
          <span>
            <Users size={28} />
          </span>
          <i />
          <span className="match-center">
            <Sparkles size={30} />
          </span>
          <i />
          <span>
            <ListTodo size={28} />
          </span>
        </div>
        <h2>
          {allDone
            ? "El equipo respondió. Encontremos el mejor encaje."
            : "Un buen reparto empieza por escuchar."}
        </h2>
        <p>
          {allDone
            ? "Combinaremos las preferencias con las horas disponibles para proponer una distribución de todo el sprint."
            : "Todos los participantes deben evaluar y entregar sus respuestas antes de calcular la asignación."}
        </p>
        <div className="readiness">
          <span>
            <CheckCircle2 size={17} />
            {s.tasks.length} tareas
          </span>
          <span>
            <Users size={17} />
            {s.progress.filter((m) => m.submitted).length}/
            {s.participants.length} encuestas
          </span>
          <span>
            <Clock3 size={17} />
            {h(s.tasks.reduce((n, t) => n + t.effort, 0))} h de esfuerzo
          </span>
        </div>
        {admin ? (
          <Button
            className="primary"
            icon={busy ? LoaderCircle : Sparkles}
            disabled={
              busy || !allDone || !["voting", "review"].includes(s.status)
            }
            onClick={onGenerate}
          >
            {busy ? "Calculando distribución…" : "Generar asignación"}
          </Button>
        ) : (
          <p>
            El administrador generará la distribución cuando todos terminen.
          </p>
        )}
        {!allDone && (
          <button className="text-button" onClick={onPoll}>
            Ir a la encuesta
          </button>
        )}
        <small>60 % interés · 40 % facilidad · Capacidad por persona</small>
      </div>
    );
  return (
    <div className="assignment-view">
      <div className="assignment-top">
        <div>
          <span className={`result-icon ${a.confirmed ? "confirmed" : ""}`}>
            <CheckCircle2 size={20} />
          </span>
          <div>
            <h2>
              {a.confirmed
                ? "Un equipo listo para construir."
                : "Una propuesta para avanzar juntos."}
            </h2>
            <p>
              {a.optimal
                ? "Afinidad total óptima demostrada"
                : "Solución válida; optimalidad no demostrada"}
              {a.balanced ? " · Desempate por capacidad" : ""}
            </p>
          </div>
        </div>
        {admin && !a.confirmed && (
          <Button
            className="primary"
            icon={Check}
            disabled={busy}
            onClick={onConfirm}
          >
            Confirmar distribución
          </Button>
        )}
        {a.confirmed && (
          <span className="confirmed-label">
            <CheckCircle2 size={16} />
            Distribución confirmada
          </span>
        )}
      </div>
      <div className="assignment-columns">
        <div>
          <div className="assignment-summary">
            <span>
              <strong>{a.rows.length}</strong> tareas con responsable
            </span>
            <span>
              <strong>{h(a.effort)} h</strong> distribuidas
            </span>
            <span>
              <strong>{h(a.score / a.rows.length)}/100</strong> afinidad media
            </span>
          </div>
          <div className="assignment-table">
            <div className="assignment-head">
              <span>Tarea</span>
              <span>Responsable</span>
              <span>Afinidad</span>
            </div>
            {a.rows.map((row) => {
              const t = s.tasks.find((t) => t.id === row.taskId),
                m = p.members.find((m) => m.userId === row.userId);
              return (
                <button key={row.taskId} onClick={() => onExplain(row)}>
                  <div>
                    <small>
                      {t.code} · {h(t.effort)} h
                    </small>
                    <strong>{t.title}</strong>
                  </div>
                  <span className="assigned-person">
                    <Avatar
                      name={m.name}
                      index={p.members.indexOf(m)}
                      size="sm"
                    />
                    <span>{m.name.split(" ")[0]}</span>
                  </span>
                  <span className="score">
                    {row.score}
                    <small>/100</small>
                    <ChevronRight size={14} />
                  </span>
                </button>
              );
            })}
          </div>
          <p className="result-caption">
            <CircleHelp size={15} />
            Selecciona una tarea para consultar su afinidad y el criterio de
            asignación.
          </p>
          {admin && !a.confirmed && (
            <button
              className="text-button"
              disabled={busy}
              onClick={onGenerate}
            >
              Volver a calcular
            </button>
          )}
        </div>
        <aside className="load-panel">
          <h3>Carga del equipo</h3>
          <p>El trabajo se adapta al tiempo disponible.</p>
          {s.participants.map((member) => {
            const m = p.members.find((u) => u.userId === member.userId),
              rows = a.rows.filter((r) => r.userId === m.userId),
              hours = rows.reduce((n, r) => n + r.effort, 0);
            return (
              <div className="load-person" key={m.userId}>
                <div>
                  <Avatar name={m.name} index={p.members.indexOf(m)} />
                  <span>
                    <strong>{m.name}</strong>
                    <small>
                      {rows.length} de {member.maxTasks} tareas
                    </small>
                  </span>
                </div>
                <div className="load-numbers">
                  <span>{h(hours)} h asignadas</span>
                  <span>{h(member.capacity)} h disponibles</span>
                </div>
                <div className="capacity-track">
                  <i
                    style={{
                      width: `${(hours / member.capacity) * 100}%`,
                      background: colors[p.members.indexOf(m) % colors.length],
                    }}
                  />
                </div>
              </div>
            );
          })}
          <div className="load-foot">
            <ShieldCheck size={18} />
            <span>Nadie supera su capacidad ni su límite de tareas.</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
function Explanation({ row, project: p, sprint: s }) {
  const task = s.tasks.find((t) => t.id === row.taskId),
    m = p.members.find((m) => m.userId === row.userId);
  return (
    <div className="modal-body">
      <small>{task.code}</small>
      <h3>{task.title}</h3>
      <div className="explain-person">
        <Avatar name={m.name} index={p.members.indexOf(m)} />
        <strong>{m.name}</strong>
        <span className="big-score">
          {row.score}
          <small>/100</small>
        </span>
      </div>
      {row.interest !== undefined && (
        <>
          <div className="explain-score">
            <span>
              Interés <b>{row.interest}/5</b>
            </span>
            <span>
              Dificultad <b>{row.difficulty}/5</b>
            </span>
          </div>
          <div className="weight-bar">
            <span style={{ width: "60%" }}>
              Interés: {15 * (row.interest - 1)} puntos
            </span>
            <span style={{ width: "40%" }}>
              Facilidad: {10 * (5 - row.difficulty)} puntos
            </span>
          </div>
        </>
      )}
      <p>
        Esta combinación forma parte de una distribución de todo el sprint. El
        resultado considera las preferencias y las restricciones de todos, por
        eso una tarea no siempre va a su candidato con mayor puntaje individual.
      </p>
      <div className="info-box">
        <Clock3 size={18} />
        <span>
          Esta tarea consume <strong>{h(row.effort)} horas</strong> de su
          capacidad.
        </span>
      </div>
      <p className="field-note">
        Los puntajes personales completos solo se muestran al administrador o a
        la persona evaluada. La afinidad no garantiza dominio técnico.
      </p>
    </div>
  );
}
function Board({
  sprint: s,
  project: p,
  user,
  admin,
  busy,
  onChange,
  onAssign,
}) {
  if (!["active", "closed"].includes(s.status))
    return (
      <Empty
        icon={LayoutGrid}
        title="Primero, acuerden quién hace qué"
        action={<Button onClick={onAssign}>Revisar asignación</Button>}
      >
        El tablero estará listo cuando el administrador confirme la
        distribución.
      </Empty>
    );
  return (
    <div className="board">
      {Object.entries(stateNames).map(([status, label]) => {
        const tasks = s.tasks.filter((t) => t.status === status);
        return (
          <section className={`board-column ${status}`} key={status}>
            <h2>
              <span className={`status-marker ${status}`} />
              {label}
              <span>{tasks.length}</span>
            </h2>
            <div className="board-tasks">
              {tasks.map((t) => {
                const m = p.members.find((m) => m.userId === t.assigneeId);
                return (
                  <article key={t.id} className="board-card">
                    <small>{t.code}</small>
                    <h3>{t.title}</h3>
                    <div className="task-labels">
                      {p.labels
                        .filter((l) => t.labelIds.includes(l.id))
                        .map((l) => (
                          <Badge key={l.id} label={l} />
                        ))}
                    </div>
                    <p>{t.description}</p>
                    <div className="board-card-bottom">
                      <span>
                        <Clock3 size={14} />
                        {h(t.effort)} h
                      </span>
                      <Avatar
                        name={m?.name}
                        index={p.members.indexOf(m)}
                        size="sm"
                      />
                    </div>
                    <select
                      aria-label={`Estado de ${t.title}`}
                      value={t.status}
                      disabled={
                        busy ||
                        s.status === "closed" ||
                        !(admin || t.assigneeId === user.id)
                      }
                      onChange={(e) => onChange(t.id, e.target.value)}
                    >
                      {Object.entries(stateNames).map(([value, name]) => (
                        <option key={value} value={value}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </article>
                );
              })}
              {!tasks.length && (
                <div className="board-empty">Sin tareas por aquí.</div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
