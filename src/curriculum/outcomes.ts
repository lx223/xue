// The subject curriculum (curriculum/ at the top of the repo), one subject at a time. Its sources, the official wording,
// are left out: they are large, and an outcome's years and versions can be read from its sources' ids.
import type { OutcomeLessons, SubjectOutcomes } from "../core/outcomes/outcomes";
import { SUBJECT_DIRS } from ".";

const outcomes = import.meta.glob<SubjectOutcomes>("../../curriculum/*.json", { import: "default" });
const lessons = import.meta.glob<OutcomeLessons>("../../curriculum/lessons/*.json", { import: "default" });

/** Computing has no outcomes: the curriculum covers maths, English and science. */
export const hasOutcomes = (subject: string) => `../../curriculum/${SUBJECT_DIRS[subject]}.json` in outcomes;

export async function loadOutcomes(subject: string): Promise<{ outcomes: SubjectOutcomes; lessons: OutcomeLessons }> {
  const file = `${SUBJECT_DIRS[subject]}.json`;
  const [o, l] = await Promise.all([outcomes[`../../curriculum/${file}`](), lessons[`../../curriculum/lessons/${file}`]()]);
  return { outcomes: o, lessons: l };
}
