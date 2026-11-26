import GLPK from "glpk.js/node";
import { solveAssignment as solve } from "../shared/solver.js";

export const solveAssignment = (sprint) => solve(sprint, GLPK);
