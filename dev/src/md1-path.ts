/**
 * Route prefix for the md1 dashboard.
 *
 * The `/demo/md1/` deploy uses an empty prefix: Vite's `base` is already
 * `/demo/md1/`, and a `/md1` route on top of that would publish `/demo/md1/md1`.
 * Local `pnpm dev` and the Emerald demo keep `/md1`.
 */
export const md1Root = __MD1_ROOT__

/** Shell, or a page under it. `md1To()` is the shell; `md1To('inbox')` is the inbox. */
export function md1To (path = ''): string {
  const rest = path.replace(/^\/+/, '')

  if (!rest) return md1Root || '/'

  return md1Root ? `${md1Root}/${rest}` : `/${rest}`
}
