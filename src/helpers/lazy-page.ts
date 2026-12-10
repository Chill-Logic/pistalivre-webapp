import { lazy, type ComponentType } from "react";

/**
 * Code-split a page that uses a named export. Each page becomes its own
 * chunk, so the first paint only downloads the screen being opened.
 * `preload()` fetches the chunk ahead of time (e.g. sibling tabs); a failed
 * preload is ignored, the real render tries again. A chunk that fails to load
 * when rendering (gone after a deploy) throws to the router's root
 * `errorElement` (`RouteErrorPage`), which reloads the tab once.
 */
export function lazyPage<Name extends string, Props extends object = object>(
  load: () => Promise<Record<Name, ComponentType<Props>>>,
  name: Name,
) {
  return Object.assign(
    lazy(() => load().then((module) => ({ default: module[name] }))),
    { preload: () => load().catch(() => undefined) },
  );
}
