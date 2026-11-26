import { parentPort, workerData } from "node:worker_threads";
import { solveAssignment } from "./solver.js";
try {
  parentPort.postMessage({ result: await solveAssignment(workerData) });
} catch (e) {
  parentPort.postMessage({ error: e.message });
}
