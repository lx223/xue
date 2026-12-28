// A storyline's picture. What the child has won is in it; the rest are only shapes.
import type { JourneyView } from "../../core/journeys/journeys";
import type { Storyline } from "../../core/journeys/types";
import type { UnitId } from "../../core/curriculum/types";
import { iconUrl } from "../../visuals/more";
import { SCENERY } from "./scenes";
import "./story.css";

interface StorySceneProps {
  view: JourneyView<Storyline>;
  /** The chapter just learnt: what it won drops into the picture. */
  won?: UnitId;
  /** The story has ended. Default: whether the child has done the finale. */
  lit?: boolean;
}

export function StoryScene({ view, won, lit = view.finale === "done" }: StorySceneProps) {
  const { journey, lessons, learnt } = view;
  const { Scene, dark } = SCENERY[journey.scene];
  return (
    <div className="st-scene" data-dark={dark} role="img" aria-label={`${learnt} of ${lessons.length} chapters done`}>
      <svg viewBox="0 0 500 300" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <Scene lit={lit} />
      </svg>
      {journey.lessons.map(({ unit, wins }, i) => (
        <img
          key={unit}
          className="st-piece"
          data-state={lit ? "learnt" : lessons[i].state}
          data-new={unit === won || undefined}
          style={{ left: `${wins.at[0]}%`, top: `${wins.at[1]}%`, width: `${wins.size}%` }}
          src={iconUrl(wins.icon)}
          alt=""
          draggable={false}
        />
      ))}
    </div>
  );
}
