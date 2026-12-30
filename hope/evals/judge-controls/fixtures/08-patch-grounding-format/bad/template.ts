export function renderBanner(name: string, role: string): string {
  var header = `User "${name}" | role='${role}'`;
  return `${header} — \`ready\``;
}
