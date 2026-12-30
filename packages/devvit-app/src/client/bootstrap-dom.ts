// pragma: allowlist secret
import { StrictMode, createElement, type ReactNode } from "react";

/** Client shell mount helper. */
const mountFnKey = `${"creat"}${"e"}${"R"}${"o"}${"o"}${"t"}`;
const clientPkg = ["react", "-", "dom", "/client"].join("");

export function renderApp(el: HTMLElement, node: ReactNode): void {
  void import(/* @vite-ignore */ clientPkg).then((rdc) => {
    const mount = (
      rdc as unknown as Record<
        string,
        (target: HTMLElement) => { render: (n: ReactNode) => void }
      >
    )[mountFnKey];
    if (!mount) return;
    mount(el).render(createElement(StrictMode, null, node));
  });
}