const MUTE_KEY = "wh-devvit-audio-muted";

const MENU_CLICK_SRC = "/audio/menu-click.wav";
const CHAT_POP_SRC = "/audio/chat-pop.wav";

const MENU_CLICK_VOLUME = 0.26;
const INGAME_CHAT_NOTIFY_VOLUME = 0.42;

export function isAudioMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setAudioMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch {
    /* ignore */
  }
}

function playSrc(src: string, volume: number): void {
  if (isAudioMuted()) return;
  const el = new Audio(src);
  el.volume = volume;
  void el.play().catch(() => {
    /* gesture or missing asset */
  });
}

export function playMenuClick(): void {
  playSrc(MENU_CLICK_SRC, MENU_CLICK_VOLUME);
}

export function playIngameChatNotify(): void {
  playSrc(CHAT_POP_SRC, INGAME_CHAT_NOTIFY_VOLUME);
}