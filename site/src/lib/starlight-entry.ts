/** The page's content entry, or undefined where a component renders outside a
 * Starlight page (the .md and llms.txt routes), which have no route data.
 * Starlight has no test for that but the error its getter throws; any other
 * error fails the build. */
export function starlightEntry(locals: App.Locals) {
  try {
    return locals.starlightRoute.entry;
  } catch (error) {
    if (error instanceof Error && error.message === "`locals.starlightRoute` is not defined") return undefined;
    throw error;
  }
}
