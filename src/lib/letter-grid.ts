/** A centered grid of letters. The start is the center of the first one. */
export function letterGrid(width: number, height: number, spacing: number) {
  const columns = Math.floor(width / spacing);
  const rows = Math.floor(height / spacing);
  return {
    columns,
    rows,
    startX: (width - (columns - 1) * spacing) / 2,
    startY: (height - (rows - 1) * spacing) / 2,
  };
}
