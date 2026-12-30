/** True in a session the SDK runs, whose origin or entrypoint says so, where nobody sees what a hook
 * shows; `MOO_HOOKS_IN_SDK=1` turns the hooks back on there. */
export async function isSdkSkipped(
  $: any,
  originKind?: string,
): Promise<boolean> {
  if ((await $.env.get("MOO_HOOKS_IN_SDK")) === "1") return false;
  if (originKind === "sdk") return true;
  const entry: string = (await $.env.get("CLAUDE_CODE_ENTRYPOINT")) ?? "";
  return entry.startsWith("sdk-");
}
