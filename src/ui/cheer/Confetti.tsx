// One throw of confetti over the whole screen. Nothing at all for people who prefer less motion.
import { useEffect, useRef } from "react";
import { makeRng } from "../../core/util/rng";
import { CONFETTI_MS, type Piece, pieceAt, throwConfetti } from "./confetti-pieces";

const MAX_DPR = 2;
const STAR = Array.from({ length: 10 }, (_, i) => {
  const [r, a] = [i % 2 ? 0.28 : 0.65, (i / 10) * 2 * Math.PI];
  return [Math.sin(a) * r, -Math.cos(a) * r] as const;
});

export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current!;
    const paint = canvas.getContext("2d")!;
    const screen = { width: canvas.clientWidth, height: canvas.clientHeight };
    const dpr = Math.min(devicePixelRatio || 1, MAX_DPR);
    canvas.width = screen.width * dpr;
    canvas.height = screen.height * dpr;
    const pieces = throwConfetti(makeRng(Date.now()));
    const start = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      const ms = Math.max(0, now - start); // a frame's time can be from just before it was asked for
      paint.setTransform(1, 0, 0, 1, 0, 0);
      paint.clearRect(0, 0, canvas.width, canvas.height);
      if (ms >= CONFETTI_MS) return;
      for (const p of pieces) drawPiece(paint, p, pieceAt(p, ms, screen), dpr);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={ref} className="confetti" aria-hidden />;
}

function drawPiece(paint: CanvasRenderingContext2D, { shape, colour }: Piece, at: ReturnType<typeof pieceAt>, dpr: number) {
  paint.setTransform(dpr, 0, 0, dpr, at.x * dpr, at.y * dpr);
  paint.rotate(at.turn);
  paint.scale(at.size, at.size * at.flat);
  paint.globalAlpha = at.alpha;
  paint.fillStyle = colour;
  paint.beginPath();
  if (shape === "strip") paint.rect(-0.5, -0.3, 1, 0.6);
  else if (shape === "dot") paint.arc(0, 0, 0.4, 0, 2 * Math.PI);
  else for (const [x, y] of STAR) paint.lineTo(x, y);
  paint.fill();
}
