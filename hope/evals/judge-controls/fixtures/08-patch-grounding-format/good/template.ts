export function renderBanner(name: string, role: string): string {
  const header = `User "${name}" | role='${role}'`;
  return `${header} — \`ready\``;
}
