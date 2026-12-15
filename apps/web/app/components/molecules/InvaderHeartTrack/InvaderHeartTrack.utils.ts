/** Compute how many slashes (0, 1, or 2) fall on the heart at the given slot index. */
export function heartSlashesAt(totalSlashes: number, index: number): 0 | 1 | 2 {
  const remaining = totalSlashes - index * 2;
  if (remaining >= 2) {
    return 2;
  }
  if (remaining === 1) {
    return 1;
  }
  return 0;
}
