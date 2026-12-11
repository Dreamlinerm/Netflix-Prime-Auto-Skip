import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * A value that only the browser knows, such as the user agent. It is
 * undefined in the pre-rendered HTML and while React hydrates it, so the
 * first render matches the HTML; React then renders again with the value.
 * Pages rendered in the browser get the value right away.
 */
export function useClientValue<T>(getValue: () => T): T | undefined {
  return useSyncExternalStore(subscribe, getValue, () => undefined);
}
