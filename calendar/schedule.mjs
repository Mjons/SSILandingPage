// The calendar of The Debugger, Issue One: thirty mornings, one a day at
// 12:47 pm in Toronto. Toronto is on winter time (UTC-5) for the whole run.
export const COUNT = 30;
export const FIRST_MORNING = 846;
export const FIRST_AT = Date.parse("2026-12-31T17:47:00Z");
const DAY = 24 * 60 * 60 * 1000;

export const releaseAt = (n) => FIRST_AT + (n - 1) * DAY;
export const morning = (n) => FIRST_MORNING + n - 1;
export const sealedName = (n) => `${String(n).padStart(2, "0")}.sealed`;
