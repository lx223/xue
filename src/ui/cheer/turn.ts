// How many right answers have been cheered on this device, so that Pip's dances take turns from one day to the next.
const KEY = "tutor.cheers.v1";
let turn: number | undefined; // for when storage is blocked

export function readTurn(): number {
  if (turn !== undefined) return turn;
  try {
    const saved = Number(localStorage.getItem(KEY));
    return Number.isSafeInteger(saved) && saved > 0 ? saved : 0;
  } catch {
    return 0;
  }
}

export function saveTurn(next: number) {
  turn = next;
  try {
    localStorage.setItem(KEY, String(next));
  } catch {
    /* storage full or blocked: kept until the page closes */
  }
}
