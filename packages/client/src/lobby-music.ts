/** Pre-match shell background music (intro / name / lobby). */

import { LOBBY_THEME_VOLUME } from "./audio-volumes.js";

const LOBBY_THEME_SRC = "/audio/lobby-theme.mp3";
const LOBBY_MUSIC_MUTE_KEY = "wh-lobby-music-muted";

type PreMatchShell = "intro" | "name" | "lobby";

let lobbyAudio: HTMLAudioElement | null = null;
/** Browsers require a user gesture before `play()`. */
let lobbyMusicUnlocked = false;

export function isLobbyMusicMuted(): boolean {
  try {
    return localStorage.getItem(LOBBY_MUSIC_MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setLobbyMusicMuted(muted: boolean): void {
  try {
    localStorage.setItem(LOBBY_MUSIC_MUTE_KEY, muted ? "1" : "0");
  } catch {
    /* ignore */
  }
  if (muted) {
    pauseLobbyMusic();
  } else if (lobbyMusicUnlocked) {
    void resumeLobbyMusicForPreMatch();
  }
}

export function unlockLobbyMusic(): void {
  lobbyMusicUnlocked = true;
}

function lobbyAudioEl(): HTMLAudioElement {
  if (!lobbyAudio) {
    lobbyAudio = new Audio(LOBBY_THEME_SRC);
    lobbyAudio.loop = true;
    lobbyAudio.volume = LOBBY_THEME_VOLUME;
    lobbyAudio.preload = "auto";
  }
  return lobbyAudio;
}

export function pauseLobbyMusic(): void {
  lobbyAudio?.pause();
}

async function playLobbyMusic(): Promise<void> {
  if (!lobbyMusicUnlocked || isLobbyMusicMuted()) return;
  const el = lobbyAudioEl();
  try {
    await el.play();
  } catch {
    /* Autoplay policy or missing file */
  }
}

let musicShell: PreMatchShell | "match" | null = null;

export function resumeLobbyMusicForPreMatch(): Promise<void> {
  if (!musicShell) return Promise.resolve();
  return playLobbyMusic();
}

/** Intro / name / lobby only — match has no background loop for now. */
export function syncLobbyMusicForShell(view: PreMatchShell | "match"): void {
  if (view === "match") {
    musicShell = null;
    pauseLobbyMusic();
    return;
  }
  musicShell = view;
  if (lobbyMusicUnlocked) {
    void playLobbyMusic();
  }
}

/** Browsers block audio until a gesture; wire once for the whole pre-match shell. */
export function installLobbyMusicGestureUnlock(): void {
  const onGesture = (): void => {
    unlockLobbyMusic();
    void resumeLobbyMusicForPreMatch();
  };
  document.addEventListener("pointerdown", onGesture, {
    capture: true,
    passive: true,
    once: true,
  });
  document.addEventListener("keydown", onGesture, { capture: true, once: true });
}