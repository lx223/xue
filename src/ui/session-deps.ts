// What a session needs from the app. Kept apart from services.ts because it pulls in every widget, and services.ts is
// part of the first download.
import type { SessionDeps } from "../core/session/session";
import { makeRng } from "../core/util/rng";
import { THEMES } from "../content/themes";
import { canRender } from "../widgets/registry";
import { type Profile, scopeFor, services } from "./services";

export function sessionDeps(p: Profile): SessionDeps {
  return {
    ...services,
    rng: makeRng(Date.now() & 0xffffffff),
    child: { name: p.name, theme: THEMES[p.theme] },
    reward: p.reward,
    canRender,
    scope: scopeFor(p),
  };
}
