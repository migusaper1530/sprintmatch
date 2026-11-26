import { createHash } from "node:crypto";
export * from "../shared/domain.js";

export function fingerprint(s) {
  return createHash("sha256")
    .update(
      JSON.stringify({
        tasks: s.tasks.map((t) => [t.id, t.version, t.effort]),
        participants: s.participants,
        ratings: s.ratings,
        submitted: s.submitted,
      }),
    )
    .digest("hex");
}
