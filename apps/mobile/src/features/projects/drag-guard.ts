const QUIET_MS = 350;

let isDragging = false;
let endedAt = 0;

export function markDragging(value: boolean): void {
  if (isDragging && !value) endedAt = Date.now();
  isDragging = value;
}

export const isAfterDrag = () => isDragging || Date.now() - endedAt < QUIET_MS;
