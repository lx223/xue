// The cards a child chooses from: subjects on the home screen, topics on a subject's page.
import { Button } from "@ui-sdk/react/button";
import "./choose.css";

interface CardProps {
  title: string;
  icon: string;
  /** Left out until the lessons have downloaded. */
  progress?: { learnt: number; total: number };
  /** Pip suggests this one. */
  suggested?: boolean;
  onPick: () => void;
}

export function Card({ title, icon, progress, suggested, onPick }: CardProps) {
  const label = [title, suggested && "Pip's pick", progress && `${progress.learnt} of ${progress.total} learnt`].filter(Boolean).join(", ");
  return (
    <Button className="ch-card" aria-label={label} data-suggested={suggested || undefined} onClick={onPick}>
      {suggested && <span className="ch-pick">⭐ Pip's pick</span>}
      <span className="ch-icon">{icon}</span>
      <span className="ch-title">{title}</span>
      <span className="ch-bar">
        <span style={{ width: `${progress ? (progress.learnt / progress.total) * 100 : 0}%` }} />
      </span>
    </Button>
  );
}
