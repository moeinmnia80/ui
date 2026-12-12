import * as React from "react";

/**
 * Typed context that throws a readable error when a part is used outside its root.
 * Returns [Provider, useContext].
 */
export function createContext<T>(rootName: string) {
  const Context = React.createContext<T | null>(null);
  Context.displayName = rootName;

  function useRequiredContext(consumerName: string): T {
    const value = React.useContext(Context);
    if (value === null) {
      throw new Error(`<${consumerName}> must be used inside <${rootName}>.`);
    }
    return value;
  }

  return [Context.Provider, useRequiredContext] as const;
}
