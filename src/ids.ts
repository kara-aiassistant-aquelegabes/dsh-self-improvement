/**
 * Entry identifiers and timestamps.
 *
 * Ids are `TYPE-YYYYMMDD-NNN` in local time, matching the day the entry was
 * seen rather than the UTC day, because the person reading the store is in the
 * former. The sequence is allocated per day per prefix from the entries already
 * on disk, so an id is never reused after a delete.
 *
 * @module dsh-self-improvement/ids
 */

/** @param {number} n @returns {string} */
const pad = (n) => String(n).padStart(2, '0');

/**
 * Local calendar day as `YYYYMMDD`.
 *
 * @param {Date} [date]
 * @returns {string}
 */
export function dayStamp(date = new Date()) {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
}

/**
 * ISO 8601 with the local offset, e.g. `2026-12-04T13:20:00-03:00`.
 *
 * @param {Date} [date]
 * @returns {string}
 */
export function nowIso(date = new Date()) {
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  const hours = pad(Math.floor(Math.abs(offset) / 60));
  const minutes = pad(Math.abs(offset) % 60);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${sign}${hours}:${minutes}`;
}

/**
 * ISO date (`YYYY-MM-DD`) for a local date.
 *
 * @param {Date} [date]
 * @returns {string}
 */
export function dateStamp(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Number of whole days between two `YYYY-MM-DD` stamps; `Infinity` when either
 * side is unparseable, so a broken entry never counts as fresh evidence.
 *
 * @param {string} from @param {string} to
 * @returns {number}
 */
export function daysBetween(from, to) {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return Number.POSITIVE_INFINITY;
  return Math.round(Math.abs(b - a) / 86_400_000);
}

/**
 * The date stamp `days` days from now, used for a review date.
 *
 * @param {number} days @param {Date} [from]
 * @returns {string}
 */
export function dateAfter(days, from = new Date()) {
  return dateStamp(new Date(from.getTime() + days * 86_400_000));
}

/**
 * Allocate the next id for a prefix on a given day.
 *
 * @param {string} prefix - `LRN`, `ERR` or `PMO`.
 * @param {string} day - `YYYYMMDD`.
 * @param {Iterable<string>} taken - ids already in use.
 * @returns {string}
 */
export function nextId(prefix, day, taken) {
  const used = new Set();
  for (const id of taken) {
    if (typeof id !== 'string' || !id.startsWith(`${prefix}-${day}-`)) continue;
    used.add(id.slice(prefix.length + day.length + 2));
  }
  for (let n = 1; n <= 999; n += 1) {
    const seq = String(n).padStart(3, '0');
    if (!used.has(seq)) return `${prefix}-${day}-${seq}`;
  }
  // Past 999 entries in one day the three-letter form cannot hold a decimal
  // sequence, so continue in base 36 which the id pattern already accepts.
  for (let n = 1000; n < 46_656; n += 1) {
    const seq = n.toString(36).toUpperCase().padStart(3, '0');
    if (!used.has(seq)) return `${prefix}-${day}-${seq}`;
  }
  throw new Error(`id space exhausted for ${prefix}-${day}`);
}
