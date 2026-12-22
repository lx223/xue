// Tiny runtime schema checker for content-as-data: scene params, widget specs, generator params.
// Returns human-readable problems ("beat 3 props.tens: expected number"), never throws.

export type Schema =
  | { t: "number"; min?: number; max?: number; int?: boolean; opt?: boolean }
  | { t: "string"; oneOf?: readonly string[]; opt?: boolean; nonEmpty?: boolean }
  | { t: "boolean"; opt?: boolean }
  | { t: "literal"; value: unknown; opt?: boolean }
  | { t: "array"; of: Schema; min?: number; max?: number; opt?: boolean }
  | { t: "tuple"; of: Schema[]; opt?: boolean }
  | { t: "object"; props: Record<string, Schema>; extra?: boolean; opt?: boolean }
  | { t: "record"; of: Schema; opt?: boolean }
  | { t: "union"; of: Schema[]; opt?: boolean; label?: string }
  | { t: "tagged"; key: string; cases: Record<string, Schema>; opt?: boolean }
  | { t: "null"; opt?: boolean }
  | { t: "any"; opt?: boolean }
  | { t: "custom"; check: (v: unknown, path: string) => string[]; opt?: boolean; label: string };

export const s = {
  num: (o: { min?: number; max?: number; int?: boolean } = {}): Schema => ({ t: "number", ...o }),
  int: (min?: number, max?: number): Schema => ({ t: "number", int: true, min, max }),
  str: (oneOf?: readonly string[]): Schema => ({ t: "string", oneOf }),
  text: (): Schema => ({ t: "string", nonEmpty: true }),
  bool: (): Schema => ({ t: "boolean" }),
  lit: (value: unknown): Schema => ({ t: "literal", value }),
  arr: (of: Schema, min?: number, max?: number): Schema => ({ t: "array", of, min, max }),
  tuple: (...of: Schema[]): Schema => ({ t: "tuple", of }),
  obj: (props: Record<string, Schema>, extra = false): Schema => ({ t: "object", props, extra }),
  record: (of: Schema): Schema => ({ t: "record", of }),
  union: (...of: Schema[]): Schema => ({ t: "union", of }),
  /** Discriminated union: picks the case by `value[key]`, e.g. Visual by `kind`. */
  tagged: (key: string, cases: Record<string, Schema>): Schema => ({ t: "tagged", key, cases }),
  nul: (): Schema => ({ t: "null" }),
  nullable: (x: Schema): Schema => ({ t: "union", of: [x, { t: "null" }] }),
  any: (): Schema => ({ t: "any" }),
  custom: (label: string, check: (v: unknown, path: string) => string[]): Schema => ({ t: "custom", label, check }),
  opt: (x: Schema): Schema => ({ ...x, opt: true }),
};

const describe = (x: Schema): string => {
  switch (x.t) {
    case "string":
      return x.oneOf ? x.oneOf.map((v) => JSON.stringify(v)).join(" | ") : "string";
    case "literal":
      return JSON.stringify(x.value);
    case "union":
      return x.label ?? x.of.map(describe).join(" | ");
    case "custom":
      return x.label;
    case "tagged":
      return `{${x.key}: ${Object.keys(x.cases).join(" | ")}}`;
    default:
      return x.t;
  }
};

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

export function check(x: Schema, v: unknown, path = "value"): string[] {
  if (v === undefined) return x.opt ? [] : [`${path}: missing (expected ${describe(x)})`];
  const bad = () => [`${path}: expected ${describe(x)}, got ${JSON.stringify(v)?.slice(0, 60)}`];
  switch (x.t) {
    case "any":
      return [];
    case "null":
      return v === null ? [] : bad();
    case "number":
      if (typeof v !== "number" || !Number.isFinite(v)) return bad();
      if (x.int && !Number.isInteger(v)) return [`${path}: expected a whole number, got ${v}`];
      if (x.min !== undefined && v < x.min) return [`${path}: ${v} is below ${x.min}`];
      if (x.max !== undefined && v > x.max) return [`${path}: ${v} is above ${x.max}`];
      return [];
    case "string":
      if (typeof v !== "string") return bad();
      if (x.oneOf && !x.oneOf.includes(v)) return bad();
      if (x.nonEmpty && !v.trim()) return [`${path}: must not be empty`];
      return [];
    case "boolean":
      return typeof v === "boolean" ? [] : bad();
    case "literal":
      return v === x.value ? [] : bad();
    case "array": {
      if (!Array.isArray(v)) return bad();
      const out: string[] = [];
      if (x.min !== undefined && v.length < x.min) out.push(`${path}: needs at least ${x.min} entries`);
      if (x.max !== undefined && v.length > x.max) out.push(`${path}: at most ${x.max} entries`);
      v.forEach((e, i) => out.push(...check(x.of, e, `${path}[${i}]`)));
      return out;
    }
    case "tuple": {
      if (!Array.isArray(v) || v.length !== x.of.length) return [`${path}: expected ${x.of.length} entries`];
      return x.of.flatMap((sx, i) => check(sx, v[i], `${path}[${i}]`));
    }
    case "object": {
      if (!isObj(v)) return bad();
      const out: string[] = [];
      for (const [k, sx] of Object.entries(x.props)) out.push(...check(sx, v[k], `${path}.${k}`));
      if (!x.extra) for (const k of Object.keys(v)) if (!(k in x.props)) out.push(`${path}.${k}: unknown field`);
      return out;
    }
    case "record": {
      if (!isObj(v)) return bad();
      return Object.entries(v).flatMap(([k, e]) => check(x.of, e, `${path}.${k}`));
    }
    case "union": {
      let best: string[] | undefined;
      for (const sx of x.of) {
        const r = check(sx, v, path);
        if (!r.length) return [];
        if (!best || r.length < best.length) best = r;
      }
      return x.of.length > 1 && !isObj(v) ? bad() : (best ?? bad());
    }
    case "tagged": {
      if (!isObj(v)) return bad();
      const tag = v[x.key];
      const c = typeof tag === "string" ? x.cases[tag] : undefined;
      if (!c) return [`${path}.${x.key}: expected ${Object.keys(x.cases).map((k) => JSON.stringify(k)).join(" | ")}, got ${JSON.stringify(tag)}`];
      return check(c, v, path);
    }
    case "custom":
      return x.check(v, path);
  }
}
