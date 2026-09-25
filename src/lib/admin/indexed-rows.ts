/**
 * Reads repeater rows named "<prefix>_<index>_<field>" out of a FormData,
 * tolerating gaps left by removed rows (indices don't need to be
 * contiguous) and returning them in ascending index order.
 *
 * For each field, the LAST submitted value under that name is used, not
 * the first — a checked checkbox submits both its "off" hidden fallback
 * and its own "on" value under the same name, and form.get()-style "take
 * the first" would always read the fallback. Taking the last is harmless
 * for every other (single-value) field, since first === last when there's
 * only ever one value.
 */
export function collectIndexedRows(form: FormData, prefix: string, fields: string[]): Record<string, string>[] {
  const indices = new Set<number>();
  for (const key of form.keys()) {
    const match = key.match(new RegExp(`^${prefix}_(\\d+)_`));
    if (match) indices.add(Number(match[1]));
  }
  return [...indices]
    .sort((a, b) => a - b)
    .map((i) => {
      const row: Record<string, string> = {};
      for (const field of fields) {
        const values = form.getAll(`${prefix}_${i}_${field}`);
        row[field] = String(values[values.length - 1] ?? "").trim();
      }
      return row;
    });
}
