import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDatabase } from "../server/db.js";
import { newProject } from "../server/domain.js";

test("los proyectos sobreviven al cierre y reapertura de la base de datos", () => {
  const directory = mkdtempSync(join(tmpdir(), "sprintmatch-"));
  try {
    const path = join(directory, "app.sqlite");
    let db = openDatabase(path);
    const project = newProject(
      { id: "usuario-prueba", name: "Prueba", email: "prueba@local.test" },
      "Proyecto persistente",
      "Datos guardados",
    );
    db.saveProject(project);
    db.close();
    db = openDatabase(path);
    assert.equal(
      db.projectsFor("usuario-prueba")[0].name,
      "Proyecto persistente",
    );
    assert.equal(db.projectsFor("otro-usuario").length, 0);
    db.close();
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
