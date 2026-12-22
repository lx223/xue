export const DAY = 24 * 60 * 60 * 1000;

export interface Clock {
  now(): number;
}

export const systemClock: Clock = { now: () => Date.now() };

/** Clock with a persisted offset, so a parent/tester can jump ahead to see re-checks come due. */
export class OffsetClock implements Clock {
  constructor(private key = "tutor.clockOffset") {}
  get offset(): number {
    try {
      return Number(localStorage.getItem(this.key) ?? 0) || 0;
    } catch {
      return 0;
    }
  }
  set offset(ms: number) {
    try {
      localStorage.setItem(this.key, String(ms));
    } catch {
      /* ignore */
    }
  }
  now() {
    return Date.now() + this.offset;
  }
}

export class FixedClock implements Clock {
  constructor(public t: number) {}
  now() {
    return this.t;
  }
  advance(ms: number) {
    this.t += ms;
  }
}
