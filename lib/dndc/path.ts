// lib/dndc/path.ts
// Tiny path get/set utility so sweep axes can address deeply nested config
// fields — including array indices — by string path, e.g.
//   "soil.density"
//   "rotations[0].years[0].fertilizations[0].nh4no3"
//
// Only the dotted + bracket-index grammar above is supported; that is all the
// sweep axes need.

export type PathValue = number | string;

// Split "rotations[0].years[1].density" -> ["rotations", 0, "years", 1, "density"]
export function parsePath(path: string): (string | number)[] {
  const tokens: (string | number)[] = [];
  for (const segment of path.split(".")) {
    const match = segment.matchAll(/([^[\]]+)|\[(\d+)\]/g);
    for (const m of match) {
      if (m[1] !== undefined) tokens.push(m[1]);
      else if (m[2] !== undefined) tokens.push(Number(m[2]));
    }
  }
  return tokens;
}

export function getPath(obj: unknown, path: string): unknown {
  let cur: unknown = obj;
  for (const key of parsePath(path)) {
    if (cur == null) return undefined;
    cur = (cur as Record<string | number, unknown>)[key];
  }
  return cur;
}

// Sets a value at `path`, mutating `obj`. Intended to be used on a fresh clone
// (see sweep.ts) — it never clones internally. Throws if the parent of the
// target does not exist, which surfaces a bad axis path early instead of
// silently creating garbage keys.
export function setPath(obj: unknown, path: string, value: PathValue): void {
  const tokens = parsePath(path);
  if (tokens.length === 0) throw new Error(`Empty config path`);
  let cur: Record<string | number, unknown> = obj as Record<string | number, unknown>;
  for (let i = 0; i < tokens.length - 1; i++) {
    const key = tokens[i];
    const next = cur[key];
    if (next == null || typeof next !== "object") {
      throw new Error(
        `Cannot resolve path "${path}": segment "${String(key)}" is missing`,
      );
    }
    cur = next as Record<string | number, unknown>;
  }
  cur[tokens[tokens.length - 1]] = value;
}
