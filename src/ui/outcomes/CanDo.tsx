// "What I can do": a child's own view of the curriculum. Grown-ups get the whole of it, in OutcomesReport.tsx.
import { Button } from "@ui-sdk/react/button";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/react/collapsible";
import { useEffect, useState } from "react";
import type { UnitId } from "../../core/curriculum/types";
import { type CanDoGroup, type CanDoItem, canDo } from "../../core/outcomes/can-do";
import { outcomeReport } from "../../core/outcomes/outcomes";
import { yearUnits } from "../../core/planner/scope";
import { SUBJECTS } from "../../core/curriculum/ids";
import { loadForChildren } from "../../curriculum/outcomes";
import { type Profile, scopeFor, services } from "../services";
import { BuddySays } from "../SpeechBubble";
import "../choose/choose.css";
import "../journey/journey.css";
import "./can-do.css";

interface CanDoProps {
  profile: Profile;
  subject: string;
  onLesson: (unit: UnitId) => void;
  onExit: () => void;
}

async function groupsFor(profile: Profile, subject: string): Promise<CanDoGroup[]> {
  const { outcomes, lessons, words } = await loadForChildren(subject);
  const { curriculum, packs, log } = services;
  const open = (id: UnitId) => packs[id] !== undefined;
  const year = new Set(yearUnits(curriculum, { ...scopeFor(profile), subjects: [subject] }, open).map((u) => u.id));
  return canDo(outcomeReport(outcomes, lessons, log.all(), curriculum), words, open, (id) => year.has(id));
}

export function CanDo({ profile, subject, onLesson, onExit }: CanDoProps) {
  const [groups, setGroups] = useState<CanDoGroup[] | null>(null);
  const [line, setLine] = useState("");
  useEffect(() => {
    let live = true;
    groupsFor(profile, subject).then(
      (g) => {
        if (!live) return;
        setGroups(g);
        setLine(hello(g, SUBJECTS[subject].toLowerCase()));
      },
      () => live && setLine("Oh no, I can't find my list! Let's try again later."),
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once: the screen opens again after a lesson
  }, []);
  // The first with something to show off is open, or else the first.
  const first = groups?.find((g) => g.can.length) ?? groups?.find((g) => g.learning.length) ?? groups?.[0];
  return (
    <div className="ch-page">
      <Button className="btn-exit" aria-label="back" onClick={onExit}>
        ✕
      </Button>
      <h1>What I can do</h1>
      <BuddySays line={line} mood={line ? "happy" : "thinking"} size={110} />
      <div className="jn-list">
        {groups?.map((g) => (
          <Group key={g.code} group={g} open={g === first} onSay={(words) => setLine(`You can ${words}!`)} onLesson={onLesson} />
        ))}
      </div>
    </div>
  );
}

function hello(groups: CanDoGroup[], subject: string): string {
  const can = groups.reduce((n, g) => n + g.can.length, 0);
  if (can) return `Look! You can do ${can} ${can === 1 ? "thing" : "things"} in ${subject}. Tap a star to hear it.`;
  if (groups.some((g) => g.learning.length)) return "You're growing your first stars! Finish the lessons to get them.";
  return "Every time you learn something, you get a star here. Which one shall we get first?";
}

function Group({ group: { title, icon, can, learning, comingNext }, open, onSay, onLesson }: { group: CanDoGroup; open: boolean; onSay: (words: string) => void; onLesson: (unit: UnitId) => void }) {
  return (
    <Collapsible className="jn-card" defaultOpen={open}>
      <CollapsibleTrigger className="jn-open cd-open">
        <span className="ch-icon" aria-hidden>
          {icon}
        </span>
        <span className="jn-title">{title}</span>
        {can.length > 0 && (
          <span className="cd-count" role="img" aria-label={`${can.length} ${can.length === 1 ? "star" : "stars"}`}>
            ⭐ {can.length}
          </span>
        )}
      </CollapsibleTrigger>
      <CollapsiblePanel className="jn-inside">
        <List title="I can…" mark="⭐" items={can} onPick={(i) => onSay(i.words)} />
        <List title="I'm learning to…" mark="🌱" items={learning} onPick={(i) => i.next && onLesson(i.next)} />
        <List title="Next, I could learn to…" mark="✨" items={comingNext} onPick={(i) => i.next && onLesson(i.next)} />
      </CollapsiblePanel>
    </Collapsible>
  );
}

function List({ title, mark, items, onPick }: { title: string; mark: string; items: CanDoItem[]; onPick: (item: CanDoItem) => void }) {
  if (!items.length) return null;
  const learnt = mark === "⭐";
  return (
    <section className="cd-part" aria-label={title}>
      <h2>{title}</h2>
      <ul className="ch-lessons">
        {items.map((i) => (
          <li key={i.id}>
            <Button className="ch-lesson cd-item" data-learnt={learnt || undefined} disabled={!learnt && !i.next} onClick={() => onPick(i)}>
              <span className="ch-badge" aria-hidden>
                {mark}
              </span>
              <span className="cd-words">
                {i.words}
                {mark === "🌱" && (
                  <span className="cd-dots" role="img" aria-label={`${i.learnt} of ${i.lessons} lessons learnt`}>
                    <span style={{ width: `${(100 * i.learnt) / i.lessons}%` }} />
                  </span>
                )}
              </span>
              {!learnt && i.next && <span aria-hidden>▶</span>}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
