// Reads `butler status <target>` output: a table of CHANNEL | UPLOAD | BUILD | VERSION.

export function butlerUserVersion(statusOutput, channel) {
  for (const line of statusOutput.split("\n")) {
    const cells = line.split("|").slice(1, -1).map((c) => c.trim());
    if (cells.length >= 4 && cells[0] === channel) return cells[cells.length - 1] || null;
  }
  return null;
}
