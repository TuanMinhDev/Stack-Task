export type FieldValues = Record<string, unknown>;

function isSame(a: unknown, b: unknown): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

export function findConflicts(
  changes: FieldValues,
  base: FieldValues,
  current: FieldValues,
): string[] {
  return Object.keys(changes).filter(
    (field) => !isSame(current[field], base[field]) && !isSame(current[field], changes[field]),
  );
}
