// Grown-ups area: progress with retention proof, content review, settings and testing tools. Built from UI SDK parts.
import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "@ui-sdk/react/accordion";
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import { Meter, MeterIndicator, MeterLabel, MeterTrack } from "@ui-sdk/react/meter";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import { toast } from "@ui-sdk/react/toast";
import { useEffect, useMemo, useState } from "react";
import { CAN_SHARE } from "../analytics";
import type { MasteryState } from "../core/learner/mastery";
import type { Curriculum } from "../core/curriculum/types";
import { SUBJECTS } from "../core/curriculum/ids";
import { parentReport, type TopicCheckReport, type UnitReport } from "../core/parent/summary";
import { PLAIN } from "../core/pip/decorations";
import { type Catalog, loadCatalog, type LoadReport } from "../catalog";
import { DAY } from "../core/util/clock";
import { THEMES } from "../content/themes";
import { Gallery } from "../widgets/Gallery";
import { EpisodePlayer } from "./EpisodePlayer";
import { ProfileForm, YearSelect, yearLabel } from "./Setup";
import { DEFAULT_YEAR } from "../core/planner/scope";
import { hasOutcomes } from "../curriculum/outcomes";
import { InstallCard } from "./install/Install";
import { OutcomesReport, OutcomesSource } from "./outcomes/OutcomesReport";
import { useUpdate } from "../offline";
import { setLook } from "./pip-look";
import { PinCard } from "./pin/PinField";
import type { ParentTab } from "./route";
import { type Profile, services, subjectsFor } from "./services";
import { SharingNotice, SharingSwitch } from "./Sharing";
import { PianoReport } from "./piano/PianoReport";
import { TablesReport } from "./tables/TablesReport";
import { clearTimes } from "./time/learning-time";
import { LearningTimeCard, LimitCard, LimitNotice } from "./time/LearningTimeCard";

const STATE: Record<MasteryState, { label: string; tone: string }> = {
  unknown: { label: "Not started", tone: "muted" },
  learning: { label: "Learning", tone: "amber" },
  secure: { label: "Learnt — re-check to come", tone: "blue" },
  learnt: { label: "Learnt ✓ remembered", tone: "green" },
  needs_review: { label: "Got wobbly", tone: "red" },
};

const fmt = (t?: number) => (t ? new Date(t).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : "—");

interface ParentPageProps {
  profile: Profile;
  onProfile: (p: Profile) => void;
  tab: ParentTab;
  onTab: (tab: ParentTab) => void;
  onClose: () => void;
}

export function ParentPage({ profile, onProfile, tab, onTab, onClose }: ParentPageProps) {
  const update = useUpdate();
  const [version, setVersion] = useState(0);
  const bump = () => setVersion((v) => v + 1);
  const now = services.clock.now();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const events = useMemo(() => services.log.all(), [version]);
  const report = useMemo(() => parentReport(events, services.curriculum, services.packs, now, profile.name), [events, now, profile.name]);

  const shiftClock = (days: number | null) => {
    services.clock.offset = days === null ? 0 : services.clock.offset + days * DAY;
    bump();
    toast(days === null ? "Clock reset to today" : `Jumped ${days} day${days > 1 ? "s" : ""} ahead`, {
      description: `App date is now ${fmt(services.clock.now())}.`,
    });
  };

  return (
    <div className="gu-page">
      <Tabs value={tab} onValueChange={(v) => onTab(v as ParentTab)} className="gu-tabs">
        <header className="gu-head">
          <h1>Grown-ups</h1>
          <TabsList aria-label="Grown-ups sections" className="gu-tablist">
            <TabsTab value="progress">Progress</TabsTab>
            <TabsTab value="content">Content</TabsTab>
            <TabsTab value="widgets">Widgets</TabsTab>
            <TabsTab value="settings">Settings</TabsTab>
          </TabsList>
          <Button className="gu-button" onClick={onClose}>
            Back to Pip
          </Button>
        </header>

        {update && (
          <section className="gu-card in-card">
            <div>
              <h2>There's a new version of Pip</h2>
              <p className="gu-fine">It takes a moment. {profile.name}'s progress stays as it is.</p>
            </div>
            <Button className="gu-button gu-primary" onClick={update}>
              Update
            </Button>
          </section>
        )}

        {profile.dailyMinutes === undefined && <LimitNotice profile={profile} onProfile={onProfile} />}

        {CAN_SHARE && profile.sharing === undefined && <SharingNotice onDone={() => onProfile({ ...profile, sharing: true })} />}

        <TabsPanel value="progress">
          {!profile.year && <AskYear profile={profile} onProfile={onProfile} />}
          <LearningTimeCard profile={profile} onSetLimit={() => onTab("settings")} />
          <section className="gu-card">
            <h2>This week</h2>
            <p className="gu-note">{report.weeklyNote}</p>
            {profile.reward && (
              <Meter value={Math.min(report.learntCount, profile.reward.goal)} max={profile.reward.goal} className="gu-meter">
                <div className="gu-meter-head">
                  <MeterLabel>Towards {profile.reward.text}</MeterLabel>
                  <span className="gu-fine">
                    {report.learntCount} of {profile.reward.goal}
                  </span>
                </div>
                <MeterTrack>
                  <MeterIndicator />
                </MeterTrack>
              </Meter>
            )}
          </section>

          {report.topicChecks.length > 0 && <TopicChecks checks={report.topicChecks} />}

          <TablesReport events={events} />

          <PianoReport events={events} />

          {subjectsFor(profile).map((s) => (
            <section key={s} className="gu-card" aria-label={SUBJECTS[s]}>
              <h2>{SUBJECTS[s]}</h2>
              {hasOutcomes(s) && <OutcomesReport subject={s} events={events} />}
              <LessonsSoFar units={report.units.filter((u) => u.subject === s && u.state !== "unknown")} />
            </section>
          ))}

          <section className="gu-card">
            <h2>Tricky bits</h2>
            {report.hardSpots.length === 0 ? (
              <p className="gu-fine">Nothing yet.</p>
            ) : (
              <ul className="gu-list">
                {report.hardSpots.slice(0, 5).map((h) => (
                  <li key={h.unit + h.misconception}>
                    {h.description} <span className="gu-fine">({h.count}×)</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <OutcomesSource childName={profile.name} />
        </TabsPanel>

        <TabsPanel value="content">
          <ContentReview profile={profile} />
        </TabsPanel>

        <TabsPanel value="widgets">
          <p className="gu-lead">Every activity type, with a demo question. Answers are checked the same way as in a session.</p>
          {tab === "widgets" && <Gallery embedded />}
        </TabsPanel>

        <TabsPanel value="settings">
          <InstallCard childName={profile.name} />
          <section className="gu-card">
            <h2>Child</h2>
            <ProfileForm
              initial={profile}
              saveLabel="Save"
              onSave={(p) => {
                onProfile(p);
                toast("Saved", { description: `Pip will call them ${p.name}.` });
              }}
            />
          </section>

          <LimitCard profile={profile} onProfile={onProfile} />

          <PinCard />

          {CAN_SHARE && (
            <section className="gu-card">
              <h2>Sharing</h2>
              <SharingSwitch checked={profile.sharing ?? true} onChange={(sharing) => onProfile({ ...profile, sharing })} />
            </section>
          )}

          <section className="gu-card">
            <h2>Testing</h2>
            <p className="gu-fine">
              Jump the clock forward to see re-checks come due. App date: <strong>{fmt(now)}</strong>
              {services.clock.offset ? ` (shifted ${Math.round(services.clock.offset / DAY)} days)` : ""}
            </p>
            <div className="gu-row">
              {[1, 2, 7].map((d) => (
                <Button key={d} className="gu-button" onClick={() => shiftClock(d)}>
                  +{d} day{d > 1 ? "s" : ""}
                </Button>
              ))}
              <Button className="gu-button" onClick={() => shiftClock(null)}>
                Reset clock
              </Button>
              <AlertDialog>
                <AlertDialogTrigger className="gu-button gu-danger">Reset progress</AlertDialogTrigger>
                <AlertDialogBackdrop className="gu-backdrop" />
                <AlertDialogContent className="gu-dialog">
                  <AlertDialogTitle>Delete all of {profile.name}'s progress?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Everything Pip knows about what {profile.name} has learnt on this device, and for how long, will be deleted. This can't be undone.
                  </AlertDialogDescription>
                  <div className="gu-row gu-dialog-actions">
                    <AlertDialogClose className="gu-button">Cancel</AlertDialogClose>
                    <AlertDialogClose
                      value="confirm"
                      className="gu-button gu-danger-solid"
                      onClick={() => {
                        services.log.clear();
                        clearTimes();
                        services.clock.offset = 0;
                        setLook(PLAIN);
                        bump();
                        toast("Progress deleted");
                      }}
                    >
                      Delete progress
                    </AlertDialogClose>
                  </div>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </section>
        </TabsPanel>
      </Tabs>
    </div>
  );
}

/** The latest score in each topic the child has been checked on. */
function TopicChecks({ checks }: { checks: TopicCheckReport[] }) {
  return (
    <section className="gu-card">
      <h2>Topic checks</h2>
      <ul className="gu-list">
        {checks.map((c) => (
          <li key={c.id}>
            <strong>
              {c.topic}: {c.correct} out of {c.total}
            </strong>{" "}
            <span className="gu-fine">
              {c.subject}, {yearLabel(c.year)}, {fmt(c.at)}
            </span>
            {c.revisit.length > 0 && <div>Worth practising: {c.revisit.join(", ")}.</div>}
          </li>
        ))}
      </ul>
      <p className="gu-fine">Mixed questions on lessons already learnt, with one try and no hints.</p>
    </section>
  );
}

/** The lessons the child has started in one subject. */
function LessonsSoFar({ units }: { units: UnitReport[] }) {
  return (
    <>
      <h3>Lessons so far</h3>
      {units.length === 0 ? (
        <p className="gu-fine">Nothing started yet.</p>
      ) : (
        <div className="gu-table-wrap">
          <table className="gu-table">
            <thead>
              <tr>
                <th>Step</th>
                <th>Status</th>
                <th>Learnt</th>
                <th>Re-checked</th>
                <th>Next re-check</th>
              </tr>
            </thead>
            <tbody>
              {units.map((u) => (
                <tr key={u.unit}>
                  <td>
                    <strong>{u.title}</strong>
                    <div className="gu-fine">{u.goal}</div>
                  </td>
                  <td>
                    <span className="gu-badge" data-tone={STATE[u.state].tone}>
                      {STATE[u.state].label}
                    </span>
                    {u.flagged && <div className="gu-fine gu-warn">Found this hard twice — worth doing together.</div>}
                  </td>
                  <td data-label="Learnt">{fmt(u.securedAt)}</td>
                  <td data-label="Re-checked">{u.lastRevisitAt ? `${fmt(u.lastRevisitAt)} ${u.stillKnew ? "✓ still knew it" : "✗ forgot"}` : "—"}</td>
                  <td data-label="Next re-check">{fmt(u.nextReview)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

/** Every lesson of a subject, whatever year the child is in and whichever subjects are on. */
function ContentReview({ profile }: { profile: Profile }) {
  const [subject, setSubject] = useState("MA");
  const [year, setYear] = useState(profile.year ?? DEFAULT_YEAR);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [failed, setFailed] = useState(false);
  const [preview, setPreview] = useState<{ unit: string; reteach: boolean } | null>(null);
  useEffect(() => {
    let live = true;
    setCatalog(null);
    setFailed(false);
    loadCatalog([subject]).then(
      (c) => live && setCatalog(c),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [subject]);
  if (preview && catalog) {
    const pack = catalog.packs[preview.unit];
    return (
      <section className="gu-preview">
        <Button className="gu-button" onClick={() => setPreview(null)}>
          ← Back to content
        </Button>
        <EpisodePlayer
          episode={preview.reteach ? pack.reteach : pack.episode}
          theme={THEMES[profile.theme]}
          childName={profile.name}
          onDone={() => setPreview(null)}
        />
      </section>
    );
  }
  return (
    <section>
      <p className="gu-lead">Drafted by the content agent. Each pack needs a person to review it before children use it.</p>
      <div className="gu-row">
        <select className="gu-select" value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Subject">
          {Object.entries(SUBJECTS).map(([code, title]) => (
            <option key={code} value={code}>
              {title}
            </option>
          ))}
        </select>
        <YearSelect value={year} onChange={setYear} />
      </div>
      {failed && <p role="alert">Could not load the lessons. Check the connection and try again.</p>}
      {!catalog && !failed && <p className="gu-fine">Loading…</p>}
      {catalog && <ContentStatus report={catalog.report} curriculum={catalog.curriculum} />}
      <Accordion multiple className="gu-accordion">
        {catalog?.curriculum.units
          .filter((u) => u.year === year && catalog.packs[u.id])
          .map((u) => {
          const p = catalog.packs[u.id];
          return (
            <AccordionItem key={u.id} value={u.id}>
              <AccordionHeader>
                <AccordionTrigger>
                  <span>
                    <strong>{u.title}</strong> <span className="gu-fine">{u.id} · v{p.version}</span>
                  </span>
                  <span className="gu-badge" data-tone={p.reviewed ? "green" : "red"}>
                    {p.reviewed ? "Reviewed" : "Not reviewed"}
                  </span>
                </AccordionTrigger>
              </AccordionHeader>
              <AccordionPanel>
                <div className="gu-panel-body">
                  <p className="gu-fine">
                    {u.goal} School step: {u.schoolStep ?? "—"}. Drafted by {p.draftedBy}.
                  </p>
                  <div className="gu-row">
                    <Button className="gu-button" onClick={() => setPreview({ unit: u.id, reteach: false })}>
                      ▶ Watch episode
                    </Button>
                    <Button className="gu-button" onClick={() => setPreview({ unit: u.id, reteach: true })}>
                      ▶ Watch re-teach
                    </Button>
                    <a className="gu-button" href={`?storyboard=${encodeURIComponent(u.id)}`} target="_blank" rel="noreferrer">
                      Storyboard
                    </a>
                  </div>
                  <h3>Episode: {p.episode.title}</h3>
                  <ol>
                    {p.episode.beats.map((b, i) => (
                      <li key={i}>
                        <code>{b.scene ?? "together"}</code> {b.say} {b.yourTurn && <em>— your turn ({b.yourTurn.widget.type})</em>}
                      </li>
                    ))}
                  </ol>
                  <h3>Questions</h3>
                  <p className="gu-fine">{p.items.map((s) => `${s.generator}${s.params ? ` ${JSON.stringify(s.params)}` : ""}`).join(" · ")}</p>
                  <h3>Misconceptions Pip reacts to</h3>
                  <ul className="gu-list">
                    {p.misconceptions.map((m) => (
                      <li key={m.id}>
                        <strong>{m.description}.</strong> Pip: “{m.reaction}” Hint: “{m.hint}”
                      </li>
                    ))}
                  </ul>
                </div>
              </AccordionPanel>
            </AccordionItem>
          );
        })}
      </Accordion>
    </section>
  );
}

/** What the app loaded: curriculum size, packs, and anything rejected or not yet buildable. */
function ContentStatus({ report: r, curriculum }: { report: LoadReport; curriculum: Curriculum }) {
  const warnings = r.packs.flatMap((p) => p.warnings.map((w) => `${p.unit}: ${w}`));
  return (
    <div className="gu-panel-body">
      <p className="gu-fine">
        Curriculum: {curriculum.objectives.length} objectives, {curriculum.units.length} knowledge points from{" "}
        {r.curriculumFiles.length} file(s). Taught: {r.taught.length}. Not yet taught (no content): {r.untaughtCount}.
      </p>
      {r.rejected.length > 0 && (
        <ul className="gu-list">
          {r.rejected.map((p) => (
            <li key={p.file}>
              <strong>Pack not loaded: {p.file}</strong> — {p.problems.slice(0, 3).join("; ")}
            </li>
          ))}
        </ul>
      )}
      {(r.curriculumProblems.length > 0 || warnings.length > 0) && (
        <p className="gu-fine">
          {r.curriculumProblems.length} curriculum problem(s), {warnings.length} content warning(s) — see the browser console.
        </p>
      )}
    </div>
  );
}

/** Profiles made before school years existed: ask once (Pip uses Year 2 until then). */
function AskYear({ profile, onProfile }: { profile: Profile; onProfile: (p: Profile) => void }) {
  const [year, setYear] = useState(DEFAULT_YEAR);
  return (
    <section className="gu-card gu-ask-year">
      <h2>Which school year is {profile.name} in?</h2>
      <p className="gu-fine">Pip teaches that year's lessons, after a short maths warm-up to spot gaps. Until you choose, Pip uses Year 2.</p>
      <div className="gu-row">
        <YearSelect value={year} onChange={setYear} />
        <Button
          className="gu-button gu-primary"
          onClick={() => {
            onProfile({ ...profile, year });
            toast("Saved", { description: `${profile.name} is in ${yearLabel(year)}.` });
          }}
        >
          Save
        </Button>
      </div>
    </section>
  );
}
