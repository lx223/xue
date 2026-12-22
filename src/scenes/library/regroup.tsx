// Regroup: base-10 blocks on a mat, then a list of animated steps — add, take away, make a ten from ten ones
// ("combine into a ten"), break a ten into ones (exchange), and the same for hundreds. Covers column addition
// and subtraction with exchange, bridging ten, and partitioning, without a scene per calculation.
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { check as checkWith, s } from "../../core/schema";
import { C } from "../../visuals/palette";
import { Cube, HundredFlat, TenStick } from "../../visuals/shapes";
import { defineScene, Stage, type SceneInput } from "../common";

export type RegroupMove = "add" | "remove" | "make-ten" | "break-ten" | "make-hundred" | "break-hundred";
export interface RegroupStep {
  do: RegroupMove;
  hundreds?: number;
  tens?: number;
  ones?: number;
}
export interface Mat {
  hundreds: number;
  tens: number;
  ones: number;
}
type RegroupP = { hundreds?: number; tens: number; ones: number; steps: RegroupStep[]; caption?: "blocks" | "total" | "none" };

const LIMIT: Mat = { hundreds: 9, tens: 19, ones: 19 };

/** The mat after each step (index 0 = start). Errors name the first step that can't happen. Pure, for tests. */
export function regroupStates(p: { hundreds?: number; tens: number; ones: number; steps: RegroupStep[] }): { states: Mat[]; errors: string[] } {
  const states: Mat[] = [{ hundreds: p.hundreds ?? 0, tens: p.tens, ones: p.ones }];
  const errors: string[] = [];
  p.steps.forEach((st, i) => {
    const m = { ...states[i] };
    const k = { hundreds: st.hundreds ?? 0, tens: st.tens ?? 0, ones: st.ones ?? 0 };
    if (st.do === "add") (m.hundreds += k.hundreds), (m.tens += k.tens), (m.ones += k.ones);
    if (st.do === "remove") (m.hundreds -= k.hundreds), (m.tens -= k.tens), (m.ones -= k.ones);
    if (st.do === "make-ten") (m.tens += 1), (m.ones -= 10);
    if (st.do === "break-ten") (m.tens -= 1), (m.ones += 10);
    if (st.do === "make-hundred") (m.hundreds += 1), (m.tens -= 10);
    if (st.do === "break-hundred") (m.hundreds -= 1), (m.tens += 10);
    if ((st.do === "add" || st.do === "remove") && k.hundreds + k.tens + k.ones === 0) errors.push(`steps[${i}]: ${st.do} needs hundreds, tens or ones`);
    for (const key of ["hundreds", "tens", "ones"] as const) {
      if (m[key] < 0) errors.push(`steps[${i}]: ${st.do} leaves ${m[key]} ${key}`);
      if (m[key] > LIMIT[key]) errors.push(`steps[${i}]: ${st.do} needs ${m[key]} ${key} (the mat holds ${LIMIT[key]})`);
    }
    states.push(m);
  });
  return { states, errors };
}

export const matText = (m: Mat) =>
  [m.hundreds ? `${m.hundreds} hundred${m.hundreds === 1 ? "" : "s"}` : "", `${m.tens} ten${m.tens === 1 ? "" : "s"}`, `${m.ones} one${m.ones === 1 ? "" : "s"}`]
    .filter(Boolean)
    .join(", ")
    .replace(/, ([^,]*)$/, " and $1");

const S = 30; // one cube
const GAP = 10;
const FS = 15; // flat's small cube

const Regroup: React.FC<SceneInput<RegroupP>> = ({ props }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { states } = regroupStates(props);
  const steps = props.steps;
  // Timing: blocks pop in over ~20 frames, then each step gets an equal slice of what's left (at most 45 frames).
  const intro = 20;
  const slot = Math.max(12, Math.min(45, (durationInFrames - intro - 15) / Math.max(1, steps.length)));
  const ps = steps.map((_, j) => Math.min(1, spring({ frame: frame - intro - j * slot, fps, config: { damping: 16 } })));
  const j = Math.max(0, ps.findIndex((p) => p < 0.999)); // the step being animated (or the last)
  const done = ps.every((p) => p >= 0.999);
  const cur = done ? steps.length : j;
  const p = done ? 1 : ps[j];
  const before = states[cur === steps.length ? steps.length : cur];
  const after = states[Math.min(steps.length, cur + 1)];
  const step = cur < steps.length ? steps[cur] : undefined;
  const pop = Math.min(1, spring({ frame: frame - 2, fps, config: { damping: 14 } }));

  // Layout big enough for every state.
  const maxH = Math.max(...states.map((m) => m.hundreds));
  const maxT = Math.max(...states.map((m) => m.tens));
  const flatCols = Math.min(3, maxH);
  const flatsW = maxH ? flatCols * (FS * 10 + GAP) + 24 : 0;
  const tx = (i: number) => 10 + flatsW + i * (S + GAP);
  const onesX0 = tx(Math.max(maxT, 1)) + 24;
  const ox = (k: number) => onesX0 + (k % 5) * (S + 6);
  const oy = (k: number) => 10 + Math.floor(k / 5) * (S + 6);
  const fx = (i: number) => 10 + (i % 3) * (FS * 10 + GAP);
  const fy = (i: number) => 10 + Math.floor(i / 3) * (FS * 10 + GAP);
  const W = onesX0 + 5 * (S + 6) + 10;
  const H = Math.max(S * 10, 4 * (S + 6), Math.ceil(maxH / 3) * (FS * 10 + GAP)) + 20;

  const out: React.ReactNode[] = [];
  const m = before;
  const mv = step?.do;
  const take = { hundreds: step?.hundreds ?? 0, tens: step?.tens ?? 0, ones: step?.ones ?? 0 };
  const gone = (i: number, n: number, k: number) => mv === "remove" && i >= n - k; // the last k blocks go
  const fade = { opacity: 1 - p, dy: p * 80 };

  // Hundreds
  for (let i = 0; i < m.hundreds; i++) {
    const leaving = gone(i, m.hundreds, take.hundreds) || (mv === "break-hundred" && i === m.hundreds - 1);
    out.push(<HundredFlat key={`h${i}`} x={fx(i)} y={fy(i) + (gone(i, m.hundreds, take.hundreds) ? fade.dy : 0)} s={FS} scale={cur === 0 ? pop : 1} opacity={leaving ? 1 - p : 1} />);
  }
  if (mv === "add" || mv === "make-hundred")
    for (let i = m.hundreds; i < after.hundreds; i++) out.push(<HundredFlat key={`h${i}`} x={fx(i)} y={fy(i)} s={FS} scale={p} />);
  // Tens
  for (let i = 0; i < m.tens; i++) {
    if (mv === "break-ten" && i === m.tens - 1) {
      for (let c = 0; c < 10; c++) {
        const k = m.ones + c;
        out.push(
          <Cube
            key={`bt${c}`}
            x={interpolate(p, [0, 1], [tx(i), ox(k)])}
            y={interpolate(p, [0, 1], [10 + c * S, oy(k)])}
            s={S}
            color={p < 0.5 ? C.ten : C.one}
            dark={p < 0.5 ? C.tenDark : C.oneDark}
          />,
        );
      }
      continue;
    }
    const leaving = gone(i, m.tens, take.tens) || (mv === "make-hundred" && i >= m.tens - 10);
    out.push(
      <TenStick key={`t${i}`} x={tx(i)} y={10 + (gone(i, m.tens, take.tens) ? fade.dy : 0)} s={S} scale={cur === 0 ? pop : 1} opacity={leaving ? 1 - p : 1} />,
    );
  }
  if (mv === "add" || mv === "break-hundred") for (let i = m.tens; i < after.tens; i++) out.push(<TenStick key={`t${i}`} x={tx(i)} y={10} s={S} scale={p} />);
  // Ones
  for (let k = 0; k < m.ones; k++) {
    if (mv === "make-ten" && k >= m.ones - 10) {
      const c = k - (m.ones - 10);
      if (p >= 0.999) continue;
      out.push(
        <Cube
          key={`o${k}`}
          x={interpolate(p, [0, 1], [ox(k), tx(m.tens)])}
          y={interpolate(p, [0, 1], [oy(k), 10 + c * S])}
          s={S}
          color={p < 0.5 ? C.one : C.ten}
          dark={p < 0.5 ? C.oneDark : C.tenDark}
        />,
      );
      continue;
    }
    const leaving = gone(k, m.ones, take.ones);
    out.push(<Cube key={`o${k}`} x={ox(k)} y={oy(k) + (leaving ? fade.dy : 0)} s={S} scale={cur === 0 ? pop : 1} opacity={leaving ? 1 - p : 1} />);
  }
  if (mv === "make-ten" && p >= 0.999) out.push(<TenStick key="made" x={tx(m.tens)} y={10} s={S} />);
  if (mv === "add") for (let k = m.ones; k < after.ones; k++) out.push(<Cube key={`o${k}`} x={ox(k)} y={oy(k)} s={S} scale={p} />);

  const shown = p > 0.5 ? after : before;
  const total = shown.hundreds * 100 + shown.tens * 10 + shown.ones;
  const caption = props.caption === "none" ? undefined : props.caption === "total" ? String(total) : matText(shown);
  return (
    <Stage caption={caption}>
      <svg x={60} y={30} width={1160} height={560} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
        <line x1={onesX0 - 14} x2={onesX0 - 14} y1={0} y2={H} stroke={C.line} strokeWidth={3} strokeDasharray="8 8" />
        {out}
      </svg>
    </Stage>
  );
};

const count = (max: number) => s.opt(s.int(0, max));
const stepSchema = s.obj({
  do: s.str(["add", "remove", "make-ten", "break-ten", "make-hundred", "break-hundred"]),
  hundreds: count(9),
  tens: count(19),
  ones: count(19),
});
const params = s.custom("Regroup params {hundreds?, tens, ones, steps, caption?}", (v, path) => {
  const base = s.obj({ hundreds: count(9), tens: s.int(0, 19), ones: s.int(0, 19), steps: s.arr(stepSchema, 1, 6), caption: s.opt(s.str(["blocks", "total", "none"])) });
  // Run the structural check first; only simulate a well-formed list.
  const errs = checkWith(base, v, path);
  return errs.length ? errs : regroupStates(v as RegroupP).errors.map((e) => `${path}.${e}`);
});

export const scenes = [
  defineScene<RegroupP>({
    name: "Regroup",
    description:
      "Base-10 blocks, then animated steps: add, remove (take away), make-ten (ten ones combine into a ten), break-ten (exchange a ten for ten ones), make-hundred, break-hundred. Caption shows the blocks, the total, or nothing.",
    params,
    component: Regroup,
  }),
];
