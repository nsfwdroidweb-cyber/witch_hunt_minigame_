/** Short 8-bit UI clicks — any button outside the match stage. */

import { MENU_CLICK_VOLUME } from "./audio-volumes.js";

const MENU_CLICK_SRC = "/audio/menu-click.wav";

/** In-match UI roots — no arcade menu click here */
const INGAME_CLICK_ROOTS =
  "#shell-match, #match-menu-dialog, #match-leave-dialog";

export function playMenuClick(): void {
  const el = new Audio(MENU_CLICK_SRC);
  el.volume = MENU_CLICK_VOLUME;
  void el.play().catch(() => {
    /* gesture or missing asset */
  });
}

export function installShellButtonClickSounds(): void {
  document.addEventListener(
    "click",
    (ev) => {
      const target = ev.target;
      if (!(target instanceof HTMLElement)) return;
      if (target.closest(INGAME_CLICK_ROOTS)) return;
      const button = target.closest("button");
      if (!button || button.disabled || button.hidden) return;
      playMenuClick();
    },
    { capture: true }
  );
}