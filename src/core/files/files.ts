// Files and folders, small enough for a Year 1 child: open files to see what is in them, give them better names, put them
// in folders, and make a picture that is only kept if it is saved. Pure data and pure functions. The widget
// (src/widgets/kinds/file-desk.tsx) draws it, and the grader marks it by how things end up (`unmetGoal`).
import type { IconName } from "../content/icon-names";

export interface FileItem {
  /** Never shown. The child's own picture is "mine". */
  id: string;
  name: string;
  /** What you see when you open it. */
  picture: IconName[];
  folder?: string;
}

export interface DeskWork {
  files: FileItem[];
  /** The file that is open. */
  open?: string;
  /** Every file that has been opened. */
  opened?: string[];
  /** The page being drawn on. */
  page?: IconName[];
  /** A page was closed without saving, and its picture is gone. */
  lost?: boolean;
}

export const MINE = "mine";
export const MOST_STAMPS = 6;

const add = <T>(list: readonly T[] | undefined, x: T): T[] => (list?.includes(x) ? [...list] : [...(list ?? []), x]);
const edit = (w: DeskWork, id: string, change: Partial<FileItem>): DeskWork => ({ ...w, files: w.files.map((f) => (f.id === id ? { ...f, ...change } : f)) });

export const openFile = (w: DeskWork, id: string): DeskWork => ({ ...w, open: id, opened: add(w.opened, id), page: id === MINE ? w.files.find((f) => f.id === MINE)?.picture : undefined });
export const rename = (w: DeskWork, id: string, name: string): DeskWork => edit(w, id, { name });
export const moveTo = (w: DeskWork, id: string, folder: string | undefined): DeskWork => edit(w, id, { folder });

export const stamp = (w: DeskWork, icon: IconName): DeskWork => ((w.page?.length ?? 0) < MOST_STAMPS ? { ...w, page: [...(w.page ?? []), icon] } : w);
const kept = (w: DeskWork) => w.files.find((f) => f.id === MINE);
export const isSaved = (w: DeskWork) => !!w.page && JSON.stringify(kept(w)?.picture) === JSON.stringify(w.page);
export function save(w: DeskWork, name: string): DeskWork {
  const file: FileItem = { id: MINE, name, picture: w.page ?? [] };
  return { ...w, files: [...w.files.filter((f) => f.id !== MINE), file] };
}
/** Close what is open. A page with something new on it that wasn't saved is lost. */
export function close(w: DeskWork): DeskWork {
  const { page, open: _, ...rest } = w;
  return page?.length && !isSaved(w) ? { ...rest, lost: true } : rest;
}

/**
 * One thing the child must have done. `key` names the reaction to give while it isn't.
 * - `open`: this file is open now. `opened`: each of these has been opened.
 * - `named`: these files have these names now, by id. `filed`: these files are in these folders.
 * - `saved`: the child's page has been saved. `closed`: nothing is open. `lost`: a page was closed without saving.
 */
export interface DeskGoal {
  open?: string;
  opened?: string[];
  named?: Record<string, string>;
  filed?: Record<string, string>;
  saved?: boolean;
  closed?: boolean;
  lost?: boolean;
  key?: string;
}

export function meets(w: DeskWork, g: DeskGoal): boolean {
  const file = (id: string) => w.files.find((f) => f.id === id);
  if (g.open && w.open !== g.open) return false;
  if (g.opened?.some((id) => !w.opened?.includes(id))) return false;
  if (Object.entries(g.named ?? {}).some(([id, name]) => file(id)?.name !== name)) return false;
  if (Object.entries(g.filed ?? {}).some(([id, folder]) => file(id)?.folder !== folder)) return false;
  if (g.saved !== undefined && !!file(MINE)?.picture.length !== g.saved) return false;
  if (g.closed !== undefined && (!w.open && !w.page) !== g.closed) return false;
  return g.lost === undefined || !!w.lost === g.lost;
}

export const unmetGoal = (w: DeskWork, goals: readonly DeskGoal[]): DeskGoal | undefined => goals.find((g) => !meets(w, g));

export const isDeskWork = (v: unknown): v is DeskWork => typeof v === "object" && v !== null && Array.isArray((v as DeskWork).files) && (v as DeskWork).files.every((f) => typeof f === "object" && f !== null && Array.isArray(f.picture));
