// What a session needs from the app. Kept apart from services.ts because it pulls in every widget, and services.ts is
// part of the first download.
import type { UnitId } from "../core/curriculum/types";
import type { SessionDeps } from "../core/session/session";
import { makeRng } from "../core/util/rng";
import { THEMES } from "../content/themes";
import { canRender } from "../widgets/registry";
import { sessionSeed } from "./checks";
import { type Profile, scopeFor, services } from "./services";

export function sessionDeps(p: Profile, chosen?: UnitId): SessionDeps {
  return {
    ...services,
    rng: makeRng(sessionSeed()),
    child: { name: p.name, theme: THEMES[p.theme] },
    reward: p.reward,
    canRender,
    scope: scopeFor(p),
    chosen,
  };
}
