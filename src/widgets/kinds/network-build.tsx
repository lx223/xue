// A network to build. Tap two parts to join them with a cable, or to take the cable away, then send something and watch it
// go. A picture sent in packets arrives in pieces, and the child puts it back together.
import { Button } from "@ui-sdk/react/button";
import { useEffect, useState } from "react";
import { linkOf, type NetSend, type NetWork, type Packet, packetsOf, toggleLink } from "../../core/making/network";
import { still } from "../../solids/Turn3D";
import { iconUrl } from "../../visuals/more";
import { VisualView } from "../../visuals/views";
import { defineWidget } from "../types";

/** Where a part is drawn, in % of the board: a little in from the edges, so that nothing sticks out. */
const spot = ([x, y]: [number, number]) => [6 + x * 0.88, 12 + y * 0.76];
const HOP = 550; // how long a message takes from one part to the next, in ms

export const widget = defineWidget("network-build", ({ spec, onAnswer, onWork }) => {
  const [work, setWork] = useState<NetWork>(spec.start);
  const [picked, setPicked] = useState<string>();
  const [note, setNote] = useState<string>();
  const [trip, setTrip] = useState<{ send: NetSend; packets: Packet[]; step: number }>();
  const part = new Map(spec.parts.map((p) => [p.id, p]));
  const pieces = spec.sends?.find((x) => x.packets);
  const arrived = pieces && work.sent?.includes(pieces.id) ? packetsOf(spec, work, pieces) : [];
  const change = (next: NetWork) => (setWork(next), onWork?.(next));

  const tap = (id: string) => {
    if (trip) return;
    if (!picked || picked === id) return setPicked(picked ? undefined : id);
    setPicked(undefined);
    const next = toggleLink(spec, work, picked, id);
    if (next === work) return setNote(spec.broken?.includes(linkOf(picked, id)) ? "That cable is broken." : "That cable stays.");
    setNote(undefined);
    change(next);
  };
  const arrive = (send: NetSend, packets: Packet[]) => {
    const lost = packets.filter((p) => p.lost).map((p) => p.n);
    setNote((lost.length ? `Packet ${lost.join(" and ")} got lost, so it was sent again. ` : "") + send.says);
    change({ ...work, sent: [...(work.sent ?? []).filter((x) => x !== send.id), send.id], order: send.packets ? [] : work.order });
  };
  const go = (send: NetSend) => {
    const packets = packetsOf(spec, work, send);
    setPicked(undefined);
    if (!packets.length) return setNote("It can't get there! There's no way through.");
    setNote(undefined);
    if (still()) arrive(send, packets);
    else setTrip({ send, packets, step: 0 });
  };
  useEffect(() => {
    if (!trip) return;
    const timer = setTimeout(() => {
      if (trip.step < Math.max(...trip.packets.map((p) => p.way.length)) - 1) return setTrip({ ...trip, step: trip.step + 1 });
      setTrip(undefined);
      arrive(trip.send, trip.packets);
    }, HOP);
    return () => clearTimeout(timer);
  });

  const line = (link: string, kind: "on" | "fixed" | "broken") => {
    const [a, b] = link.split("-").map((id) => spot(part.get(id)!.at));
    return <line key={link} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} data-kind={kind} data-link={link} />;
  };

  return (
    <div className="widget-choice nb">
      {spec.show && <VisualView visual={spec.show} />}
      <div className="nb-board" role="group" aria-label="the network">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {spec.fixed?.map((x) => line(x, "fixed"))}
          {work.links.map((x) => line(x, "on"))}
          {spec.broken?.map((x) => line(x, "broken"))}
        </svg>
        {spec.broken?.map((x) => {
          const [a, b] = x.split("-").map((id) => spot(part.get(id)!.at));
          return <i key={x} className="nb-cut" style={{ left: `${(a[0] + b[0]) / 2}%`, top: `${(a[1] + b[1]) / 2}%` }} role="img" aria-label={`broken cable from ${x.split("-").map((id) => part.get(id)!.name).join(" to ")}`}>✂</i>;
        })}
        {spec.parts.map((p) => {
          const [x, y] = spot(p.at);
          const style = { left: `${x}%`, top: `${y}%` };
          const inside = (
            <>
              <img src={iconUrl(p.icon)} alt="" />
              <span>{p.name}</span>
            </>
          );
          if (spec.locked) return <div key={p.id} className="nb-part" style={style}>{inside}</div>;
          const to = [...work.links, ...(spec.fixed ?? [])].filter((x) => x.split("-").includes(p.id)).map((x) => part.get(x.split("-").find((id) => id !== p.id)!)!.name);
          return (
            <button key={p.id} type="button" className="nb-part" style={style} data-part={p.id} aria-pressed={picked === p.id} aria-label={`${p.name}${to.length ? `, joined to ${to.join(", ")}` : ", not joined"}`} onClick={() => tap(p.id)}>
              {inside}
            </button>
          );
        })}
        {trip?.packets.map((p) => {
          const [x, y] = spot(part.get(p.way[Math.min(trip.step, p.way.length - 1)])!.at);
          return (
            <span key={p.n} className="nb-moving" style={{ left: `${x + (p.n - (trip.packets.length + 1) / 2) * 4}%`, top: `${y}%`, transitionDuration: `${HOP}ms` }} aria-hidden>
              {trip.send.packets ? <b>{p.n}</b> : <img src={iconUrl(trip.send.icon)} alt="" />}
            </span>
          );
        })}
      </div>
      <p className="nb-note" data-hint={note ? undefined : true} aria-live="polite">
        {note ?? (spec.locked ? "" : picked ? `Now tap what to join the ${part.get(picked)!.name} to.` : "Tap two things to join them. Tap them again to take the cable away.")}
      </p>
      {arrived.length > 0 && (
        <div className="nb-packets" role="group" aria-label="packets that arrived">
          <span>
            {arrived.map((p) => (
              <button key={p.n} type="button" aria-label={`packet ${p.n} of ${arrived.length}`} disabled={work.order?.includes(p.n)} onClick={() => change({ ...work, order: [...(work.order ?? []), p.n] })}>
                {p.n}
              </button>
            ))}
          </span>
          <span className="nb-picture" role="img" aria-label={work.order?.length ? `put together: ${work.order.join(", ")}` : "nothing put together yet"}>
            {arrived.map((_, i) => {
              const n = work.order?.[i];
              return <i key={i} style={n ? { backgroundImage: `url(${iconUrl(pieces!.icon)})`, backgroundSize: `${arrived.length * 100}% 100%`, backgroundPosition: `${((n - 1) / (arrived.length - 1)) * 100}% 0` } : undefined} />;
            })}
          </span>
          <button type="button" className="nb-again" disabled={!work.order?.length} onClick={() => change({ ...work, order: [] })}>
            Undo
          </button>
        </div>
      )}
      {spec.sends && (
        <div className="nb-sends" role="group" aria-label="things to send">
          {spec.sends.map((x) => (
            <button key={x.id} type="button" data-send={x.id} disabled={!!trip} onClick={() => go(x)}>
              <img src={iconUrl(x.icon)} alt="" />
              {x.text}
            </button>
          ))}
        </div>
      )}
      <div className="w-check">
        <Button className="btn btn-go" onClick={() => onAnswer(work)}>
          Check ✓
        </Button>
      </div>
    </div>
  );
});
