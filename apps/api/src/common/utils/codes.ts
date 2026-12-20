export function nextCode(prefix: string, count: number, width = 4) {
  return `${prefix}-${String(count + 1).padStart(width, '0')}`;
}
