// Try the device: something goes in, the device does its job (or not), and something comes out.
import { Button } from "@ui-sdk/react/button";
import { useState } from "react";
import { DEVICES, type DeviceName, type DeviceWork, doneBy, type Face, jobOf, STUFF, tryNote } from "../../core/making/devices";
import { speak } from "../../ui/speech";
import { iconUrl } from "../../visuals/more";
import { Pic } from "../../visuals/pictures";
import { VisualView } from "../../visuals/views";
import { ClueSign } from "../parts";
import { playNote } from "../studio-sounds";
import { defineWidget } from "../types";

export const widget = defineWidget("try-device", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<DeviceWork>(spec.start);
  const { things, devices, labels, rounds } = spec;
  const last = work.did.at(-1);
  const [give, setGive] = useState(last?.give ?? things[0]);
  const turn = doneBy(spec, work.did).length;
  const shown = last && last.give === give ? last : undefined;
  const job = shown && jobOf(shown);
  const use = (d: DeviceName) => {
    const go = { give, use: d };
    const next = { did: [...work.did, go].slice(-40) };
    const now = doneBy(spec, next.did).length;
    setWork(next);
    onWork?.(next);
    playNote(jobOf(go) ? 660 : 180, 0.3, 0.4);
    void speak(now > turn && rounds[now] ? `${tryNote(go)} ${rounds[now].say}` : tryNote(go));
  };
  return (
    <div className="widget-choice td">
      {spec.show && <VisualView visual={spec.show} />}
      <ClueSign say={rounds[Math.min(turn, rounds.length - 1)].say} many={rounds.length > 1} done={turn >= rounds.length} />
      <div className="td-stage" data-labels={labels}>
        <Box label={labels && "input"} name={same(STUFF[give]) ? "" : STUFF[give].name}><Picture face={STUFF[give].face} /></Box>
        <i aria-hidden="true">▶</i>
        <Box label={labels && "process"} name={shown ? (labels && job ? job.does : DEVICES[shown.use].name) : ""}>{shown ? <Picture face={DEVICES[shown.use].face} /> : <span>?</span>}</Box>
        <i aria-hidden="true">▶</i>
        <Box key={work.did.length} label={labels && "output"} name={job?.gives ?? ""} ok={!!job}>{job ? <Picture face={job.out} /> : <span>{shown ? "✕" : "?"}</span>}</Box>
      </div>
      <p className="td-note" aria-live="polite" data-ok={!!job || undefined}>{shown ? tryNote(shown) : "Tap one to try it!"}</p>
      {things.length > 1 && (
        <div className="td-things" role="group" aria-label="what goes in">
          {things.map((t) => (
            <Button key={t} className="btn btn-soft" aria-pressed={t === give} onClick={() => { setGive(t); void speak(STUFF[t].name); }}>
              {!same(STUFF[t]) && <Picture face={STUFF[t].face} />}
              <span>{STUFF[t].name}</span>
            </Button>
          ))}
        </div>
      )}
      <div className="td-devices" role="group" aria-label="what to try">
        {devices.map((d) => (
          <Button key={d} className="btn btn-soft" onClick={() => use(d)}>
            <Picture face={DEVICES[d].face} />
            <span>{DEVICES[d].name}</span>
          </Button>
        ))}
      </div>
      <div className="w-check">
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>Check ✓</Button>
      </div>
    </div>
  );
});

/** Words that are their own picture ("2 + 3") are written once. */
const same = (s: { name: string; face: Face }) => "text" in s.face && s.face.text === s.name;

function Box({ label, name, ok, children }: { label?: string; name: string; ok?: boolean; children: React.ReactNode }) {
  return (
    <div className="td-box" data-ok={ok || undefined}>
      {label && <em>{label}</em>}
      {children}
      <b>{name}</b>
    </div>
  );
}
function Picture({ face }: { face: Face }) {
  if ("text" in face) return <strong aria-hidden="true" data-long={face.text.length > 5 || undefined}>{face.text}</strong>;
  if ("icon" in face) return <img src={iconUrl(face.icon)} alt="" draggable={false} />;
  return <svg className="td-pic" viewBox="0 0 100 100" aria-hidden="true"><Pic pic={face.pic} x={0} y={0} s={100} /></svg>;
}
