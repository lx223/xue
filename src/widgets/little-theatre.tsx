// The little theatre above a sentence: it plays what the sentence says now. All of it is drawn from the scene, and all of the
// movement is in the style sheet, so that it stands still for those who asked for less motion.
import type { IconName } from "../core/content/icon-names";
import type { Moment, Scene } from "../core/making/scenes";
import { iconUrl } from "../visuals/more";

const PX = { tiny: 26, small: 42, usual: 64, big: 92, huge: 124 };
const WHEN = { past: "Before now", now: "Now", next: "Still to come" };

function Cast({ icon, many = 1, size, badges }: { icon: IconName; many?: number; size?: Scene["size"]; badges?: IconName[] }) {
  const px = Math.min(PX[size ?? "usual"], many > 2 ? 150 / many + 12 : 200);
  return (
    <span className="lt-cast">
      {Array.from({ length: many }, (_, i) => (
        <img key={i} src={iconUrl(icon)} alt="" width={px} height={px} />
      ))}
      {!!badges?.length && <span className="lt-badges">{badges.map((b, i) => <img key={`${b}${i}`} src={iconUrl(b)} alt="" />)}</span>}
    </span>
  );
}

function TimeLine({ time }: { time: Moment[] }) {
  return (
    <div className="lt-time">
      <i />
      <b>now</b>
      {time.map(({ icon, at, until }, i) => (
        <span key={`${icon}${at}${until}`} data-long={until !== undefined || undefined} data-row={i} style={{ left: `${at * 9 + 5}%`, width: until === undefined ? undefined : `${(until - at) * 9}%` }}>
          <img src={iconUrl(icon)} alt="" />
        </span>
      ))}
    </div>
  );
}

export function LittleTheatre({ scene, says }: { scene: Scene; says?: string }) {
  const { who, many, size, with: badges, to, toMany, toSize, act, pace, where, sky, when, time } = scene;
  const text = says ?? scene.says;
  return (
    <div className="lt" aria-live="polite">
      {who && (
        <div className="lt-stage" data-sky={sky ?? "day"} data-when={when} data-where={to ? (where ?? "apart") : undefined} data-act={act} data-pace={pace}>
          {to && where === "between" && (
            <div className="lt-to" data-second>
              <Cast icon={to} size={toSize} />
            </div>
          )}
          {to && (
            <div className="lt-to">
              <Cast icon={to} many={toMany} size={toSize ?? (where && where !== "beside" && where !== "between" ? "big" : undefined)} />
            </div>
          )}
          <div className="lt-who">
            <Cast key={`${who}${many}${size}`} icon={who} many={many} size={size} badges={act === "sleep" ? [...(badges ?? []), "zzz"] : badges} />
          </div>
          {when && <small>{WHEN[when]}</small>}
        </div>
      )}
      {time && <TimeLine time={time} />}
      {text && <p>{text}</p>}
    </div>
  );
}
