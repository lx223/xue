// Grown-ups: how long the child has been learning, and the daily limit.
import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { useState } from "react";
import { isPin } from "../../core/pin/pin";
import { AREAS, byArea, type Day, DEFAULT_LIMIT, inWords, lastDays, limitToday, MINUTE } from "../../core/time/learning-time";
import { loadLock, setPin } from "../pin/lock";
import { PinField } from "../pin/PinField";
import { type Profile, services } from "../services";
import { allowMoreToday, limitOf, timeLog, useTimeLeft } from "./learning-time";

const DAYS_SHOWN = 7;
const LIMITS = [10, 15, 20, 30, 45, 60, 90, 120];
const EXTRA = 15; // minutes a grown-up can add to today with one tap

export function LearningTimeCard({ profile, onSetLimit }: { profile: Profile; onSetLimit: () => void }) {
  const left = useTimeLeft(profile);
  const limit = limitOf(profile);
  const log = timeLog();
  const now = services.clock.now();
  const days = lastDays(log, now, DAYS_SHOWN);
  const today = days[DAYS_SHOWN - 1];
  return (
    <section className="gu-card">
      <h2>Learning time</h2>
      <p className="gu-note">
        <strong>{inWords(today.total)}</strong> today
        {limit > 0 && `, with a limit of ${inWords(limitToday(log, now, limit))}`}.
        {left === 0 && ` ${profile.name}'s time is up until tomorrow.`}
      </p>
      <div className="gu-row">
        {limit > 0 && (
          <Button
            className={left === 0 ? "gu-button gu-primary" : "gu-button"}
            onClick={() => {
              allowMoreToday(profile, EXTRA);
              toast(`${EXTRA} more minutes today`, { description: "The usual limit is back tomorrow." });
            }}
          >
            Allow {EXTRA} more minutes today
          </Button>
        )}
        <Button className="gu-button" onClick={onSetLimit}>
          {limit ? "Change the limit" : "Set a daily limit"}
        </Button>
      </div>
      <TimeChart days={days} />
      <p className="gu-fine">Counts lessons, practice, times tables and piano. Pip stops counting after 2 minutes with nothing happening.</p>
    </section>
  );
}

const dayName = (d: Day, weekday: "short" | "long") => d.date.toLocaleDateString("en-GB", { weekday });

const split = (days: Day[]) =>
  byArea(days)
    .map(({ area, ms }) => `${AREAS[area] ?? area} ${inWords(ms)}`)
    .join(", ");

/** Minutes a day. Pointing at a day, or tapping it, shows what the time went on. */
function TimeChart({ days }: { days: Day[] }) {
  const [shown, setShown] = useState<string | null>(null);
  const longest = Math.max(...days.map((d) => d.total));
  if (!longest) return <p className="gu-fine">Nothing in the last {days.length} days yet.</p>;
  const day = days.find((d) => d.key === shown);
  const sum = days.reduce((ms, d) => ms + d.total, 0);
  const about = (d: Day) => `${dayName(d, "long")}: ${inWords(d.total)}${d.total ? ` (${split([d])})` : ""}`;
  return (
    <figure className="time-chart" onPointerLeave={(e) => e.pointerType === "mouse" && setShown(null)}>
      <figcaption>Minutes a day</figcaption>
      <div className="time-days">
        {days.map((d) => (
          <Button
            key={d.key}
            className="time-day"
            aria-label={about(d)}
            onPointerEnter={(e) => e.pointerType === "mouse" && setShown(d.key)}
            onClick={() => setShown(d.key)} // a tap: lifting the finger also "leaves", and Safari doesn't focus a tapped button
            onFocus={() => setShown(d.key)}
            onBlur={() => setShown(null)}
          >
            <span className="time-plot">
              <span className="time-value">{d.total > 0 && Math.max(1, Math.round(d.total / MINUTE))}</span>
              <span className="time-bar" style={{ height: `${(d.total / longest) * 100}%` }} />
            </span>
            <span className="time-label">{d === days.at(-1) ? "Today" : dayName(d, "short")}</span>
          </Button>
        ))}
      </div>
      <p className="gu-fine time-about">{day ? about(day) : `Last ${days.length} days: ${inWords(sum)} (${split(days)})`}</p>
    </figure>
  );
}

export function LimitSelect({ value, onChange }: { value: number; onChange: (minutes: number) => void }) {
  return (
    <select className="gu-select" aria-label="Learning time each day" value={value} onChange={(e) => onChange(Number(e.target.value))}>
      <option value={0}>No limit</option>
      {LIMITS.map((m) => (
        <option key={m} value={m}>
          {inWords(m * MINUTE)}
        </option>
      ))}
    </select>
  );
}

export function LimitCard({ profile, onProfile }: { profile: Profile; onProfile: (p: Profile) => void }) {
  return (
    <section className="gu-card">
      <h2>Daily limit</h2>
      <LimitSelect
        value={limitOf(profile)}
        onChange={(dailyMinutes) => {
          onProfile({ ...profile, dailyMinutes });
          toast("Saved", { description: dailyMinutes ? `Up to ${inWords(dailyMinutes * MINUTE)} a day.` : "No daily limit." });
        }}
      />
      <p className="gu-fine">
        When the time is up, {profile.name} can finish the lesson or song they are on. Then Pip says goodbye until tomorrow. You can allow more time for a
        day in Progress.
      </p>
    </section>
  );
}

/** For families who set Pip up before there was a limit: why it is there, how to change it, and the chance to set a PIN. */
export function LimitNotice({ profile, onProfile }: { profile: Profile; onProfile: (p: Profile) => void }) {
  const [minutes, setMinutes] = useState(DEFAULT_LIMIT);
  const [pin, setTyped] = useState("");
  const [locked] = useState(() => loadLock() !== null);
  return (
    <section className="gu-card">
      <h2>New in Pip: a daily limit</h2>
      <p className="gu-note">
        {profile.name} now has {inWords(DEFAULT_LIMIT * MINUTE)} of learning a day. When it's up, they finish what they're on, and Pip says goodbye until
        tomorrow. Change it or turn it off here, or later in Settings.
      </p>
      <form
        className="gu-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (isPin(pin)) setPin(pin);
          onProfile({ ...profile, dailyMinutes: minutes });
        }}
      >
        <LimitSelect value={minutes} onChange={setMinutes} />
        {!locked && <PinField value={pin} onChange={setTyped} label="PIN for grown-ups (optional)" />}
        <div className="gu-row">
          <Button type="submit" className="gu-button gu-primary" disabled={pin !== "" && !isPin(pin)}>
            OK
          </Button>
        </div>
      </form>
    </section>
  );
}
