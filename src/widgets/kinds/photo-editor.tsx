// A camera to look through, then the photo it took, and tools that do to the picture what they do in a real photo app.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { CORNERS, cutsOf, cutSide, EDIT_TOOLS, edgeAt, lighten, MOST_CUTS, type PhotoTool, type PhotoWork, type Scene, SIDES, turnPhoto } from "../../core/making/photo";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

export const widget = defineWidget("photo-editor", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<PhotoWork>(spec.start);
  const [cropping, setCropping] = useState(false);
  const [before, setBefore] = useState<PhotoWork[]>([]); // for Undo
  const change = (next: PhotoWork, undoing = false) => {
    setBefore(undoing ? before.slice(0, -1) : [...before, work]);
    setWork(next);
    onWork?.(next);
  };
  const can = (t: PhotoTool) => spec.tools.includes(t);
  const { taken, light = 0 } = work;
  const tool = (label: string, on: () => void, extra?: { "aria-pressed"?: boolean; disabled?: boolean }) => (
    <button key={label} type="button" onClick={on} {...extra}>
      {label}
    </button>
  );

  return (
    <div className="widget-choice ph">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="ph-table">
        <Photo scene={spec} work={work} />
        {cropping &&
          SIDES.map((side) => (
            <button key={side} type="button" className="ph-cut" data-side={side} aria-label={`cut a strip off the ${side}`} disabled={cutsOf(work)[edgeAt(work, side)] === MOST_CUTS} onClick={() => change(cutSide(work, side))}>
              ✂
            </button>
          ))}
      </div>
      <div className="ph-tools" role="group" aria-label={taken ? "photo tools" : "camera"}>
        {taken ? (
          <>
            {can("turn") && tool("Turn", () => change(turnPhoto(work)))}
            {can("light") && tool("Brighter", () => change(lighten(work, 1)), { disabled: light === 2 })}
            {can("light") && tool("Darker", () => change(lighten(work, -1)), { disabled: light === -2 })}
            {can("crop") && tool("Crop", () => setCropping(!cropping), { "aria-pressed": cropping })}
            {can("smaller") && tool(work.small ? "Bigger" : "Smaller", () => change({ ...work, small: !work.small }))}
            {EDIT_TOOLS.some(can) && tool("Undo", () => change(before.at(-1)!, true), { disabled: !before.at(-1)?.taken })}
            {can("shutter") && tool("Take it again", () => change({ ...work, taken: false }))}
          </>
        ) : (
          <>
            {can("still") && tool("Hold still", () => change({ ...work, still: !work.still }), { "aria-pressed": !!work.still })}
            {can("close") && tool("Get close", () => change({ ...work, close: !work.close }), { "aria-pressed": !!work.close })}
            {can("lamp") && tool("Light on", () => change({ ...work, light: light ? 0 : -2 }), { "aria-pressed": !light })}
          </>
        )}
      </div>
      <div className="w-check">
        {!taken && can("shutter") ? (
          <Button className="btn btn-go" onClick={() => change({ ...work, taken: true })}>
            📷 Take the photo
          </Button>
        ) : (
          <Button className="btn btn-go" onClick={() => onAnswer(work)}>
            Check ✓
          </Button>
        )}
      </div>
    </div>
  );
});

const STRIP = 100 / 8;
const DARKNESS = [0.22, 0.5, 1, 1.5, 2.1];

function describe({ taken, still, close, light = 0, turn = 0, small }: PhotoWork, gone: boolean, { subject, spoiler }: Scene) {
  const what = subject.replaceAll("-", " ");
  const bad = [!still && "blurred", light < 0 && "too dark", light > 0 && "too bright", turn && (turn === 2 ? "upside down" : "sideways"), small && "small", !close && "far away"].filter(Boolean);
  return `${taken ? "a photo" : "through the camera"}: ${what}${bad.length ? `, ${bad.join(", ")}` : ""}${spoiler && !gone ? `, with a ${spoiler.what.replaceAll("-", " ")} in the ${spoiler.at} corner` : ""}`;
}

function Photo({ scene, work }: { scene: Scene; work: PhotoWork }) {
  const { subject, spoiler } = scene;
  const { taken, still, close, light = 0, turn = 0, small } = work;
  const [top, right, bottom, left] = cutsOf(work).map((n) => n * STRIP);
  const at = spoiler ? CORNERS.indexOf(spoiler.at) : 0;
  const [sx, sy] = [at === 1 || at === 2 ? 76 : 0, at > 1 ? 76 : 0];
  const gone = !spoiler || top > sy + 20 || left > sx + 20 || 100 - bottom < sy + 5 || 100 - right < sx + 5;
  const size = close ? 52 : 22;
  return (
    <div className="ph-photo" data-taken={taken || undefined} data-shaky={(!taken && !still) || undefined} role="img" aria-label={describe(work, gone, scene)}>
      <svg viewBox="0 0 100 100" aria-hidden style={{ filter: `brightness(${DARKNESS[light + 2]})${still ? "" : " blur(5px)"}`, transform: `rotate(${turn * 90}deg) scale(${small ? 0.5 : 1})`, clipPath: `inset(${top}% ${right}% ${bottom}% ${left}%)` }}>
        <rect width="100" height="100" fill="#bae6fd" />
        <path d="M0 62 Q22 46 50 58 T100 54 V100 H0Z" fill="#86efac" />
        <path d="M0 78 Q40 66 100 76 V100 H0Z" fill="#4ade80" />
        <image href={iconUrl("sun")} x="42" y="4" width="15" height="15" />
        <image href={iconUrl(subject)} x={50 - size / 2} y={close ? 32 : 52} width={size} height={size} />
        {spoiler &&
          (spoiler.what === "thumb" ? (
            <g transform={`rotate(${at * 90} 50 50)`}>
              <path d="M-4 16 Q-2 -4 16 -4 Q25 2 23 13 Q17 25 4 23Z" fill="#c98a63" />
              <path d="M14 3 Q22 4 21 12 Q15 15 11 10Z" fill="#f0c4a8" />
            </g>
          ) : (
            <image href={iconUrl(spoiler.what)} x={sx + 1} y={sy + 1} width="22" height="22" />
          ))}
      </svg>
    </div>
  );
}
