/** The file with `log` added above the 1-based `line`. */
export function withLog(code: string, line: number, log: string): string {
  const lines = code.split('\n');
  lines.splice(line - 1, 0, log);
  return lines.join('\n');
}
