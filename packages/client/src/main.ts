import type {
  ChatChannel,
  ChatLineMessage,
  PrivateEnvelope,
  PublicEnvelope,
  ServerMessage,
  TeenId,
} from "@witch-hunt/shared";
import {
  isLobbyMusicMuted,
  setLobbyMusicMuted,
  installLobbyMusicGestureUnlock,
  syncLobbyMusicForShell,
  unlockLobbyMusic,
} from "./lobby-music.js";
import { CLIENT_VERSION } from "./client-version.js";
import { playIngameChatNotify } from "./chat-notify-sfx.js";
import { installShellButtonClickSounds, playMenuClick } from "./menu-sfx.js";
import { mountSecondaryTabBlocker, startSingleTabGuard } from "./single-tab-guard.js";
import {
  DISPLAY_NAME_MAX,
  type Faction,
  ROLE_DISPLAY,
  type RoleId,
  TEEN_DISPLAY_NAMES,
  stageBackgroundCoverRect,
  displaySeatIndex,
  stageSeatPixel,
  teenSpriteKey,
  teenSilhouetteKey,
  validateDisplayName,
  validateChatText,
  type DisplayNameErrorCode,
} from "@witch-hunt/shared";
import { createWebSocketMatchTransport } from "./transport/ws-match-transport.js";

const params = new URLSearchParams(location.search);
const embedDev = params.get("embed") === "dev";
const legacyMatchId = params.get("matchId");
const singleTabGuardDisabled =
  params.get("previewVote") === "1" || params.get("allowMultiTab") === "1";
if (!startSingleTabGuard({ disabled: singleTabGuardDisabled })) {
  mountSecondaryTabBlocker();
  throw new Error("Witch Hunt blocked: another tab is already active");
}
const stored = loadLobbySession();

const lobbyId =
  params.get("lobbyId") ?? stored?.lobbyId ?? legacyMatchId ?? null;
const playerToken = params.get("playerToken") ?? stored?.playerToken ?? null;
const PLAYER_ID_STORAGE_KEY = "playerId";
const SESSION_TOKEN_STORAGE_KEY = "sessionToken";
const DISPLAY_NAME_STORAGE_KEY = "displayName";
const LEGACY_DISPLAY_NAME_KEY = "wh_display_name";

function ensureStoredPlayerId(): string {
  const fromQuery = params.get("playerId")?.trim();
  if (fromQuery) {
    try {
      localStorage.setItem(PLAYER_ID_STORAGE_KEY, fromQuery);
      sessionStorage.setItem(PLAYER_ID_STORAGE_KEY, fromQuery);
    } catch {
      /* ignore */
    }
    return fromQuery;
  }
  try {
    const existing =
      localStorage.getItem(PLAYER_ID_STORAGE_KEY)?.trim() ||
      sessionStorage.getItem(PLAYER_ID_STORAGE_KEY)?.trim();
    if (existing) {
      localStorage.setItem(PLAYER_ID_STORAGE_KEY, existing);
      return existing;
    }
    if (stored?.playerId?.trim()) {
      localStorage.setItem(PLAYER_ID_STORAGE_KEY, stored.playerId);
      sessionStorage.setItem(PLAYER_ID_STORAGE_KEY, stored.playerId);
      return stored.playerId;
    }
    const id = crypto.randomUUID();
    localStorage.setItem(PLAYER_ID_STORAGE_KEY, id);
    sessionStorage.setItem(PLAYER_ID_STORAGE_KEY, id);
    return id;
  } catch {
    return `dev-${Math.random().toString(36).slice(2, 10)}`;
  }
}

const playerId = ensureStoredPlayerId();

function readStoredDisplayNameFrom(storage: Storage): string | null {
  const keys = [LEGACY_DISPLAY_NAME_KEY, DISPLAY_NAME_STORAGE_KEY];
  for (const key of keys) {
    const v = storage.getItem(key)?.trim();
    if (!v) continue;
    const p = validateDisplayName(v);
    if (p.ok) return p.name;
  }
  return null;
}

function loadStoredDisplayName(): string | null {
  try {
    let fromLocal: string | null = null;
    let fromSession: string | null = null;
    try {
      fromLocal = readStoredDisplayNameFrom(localStorage);
    } catch {
      /* ignore */
    }
    try {
      fromSession = readStoredDisplayNameFrom(sessionStorage);
    } catch {
      /* ignore */
    }
    const best = fromLocal ?? fromSession;
    if (best) return best;
    if (stored?.displayName) {
      const p = validateDisplayName(stored.displayName);
      if (p.ok) return p.name;
    }
  } catch {
    /* ignore */
  }
  const fromQuery = params.get("name") ?? params.get("displayName");
  if (fromQuery) {
    const p = validateDisplayName(fromQuery);
    if (p.ok) return p.name;
  }
  return null;
}

function resolveInitialDisplayName(): string | null {
  return loadStoredDisplayName();
}

const displayName = resolveInitialDisplayName();

const apiBase = (import.meta.env.VITE_API_URL as string | undefined) ?? "";

const DEFAULT_FEEDBACK_URL =
  "https://github.com/n0social/Witch_Hunt_Game/issues/new/choose";
const introFeedbackBtn = document.getElementById(
  "intro-feedback-btn",
) as HTMLAnchorElement | null;
if (introFeedbackBtn) {
  introFeedbackBtn.href =
    (import.meta.env.VITE_FEEDBACK_URL as string | undefined) ||
    DEFAULT_FEEDBACK_URL;
}

const phaseBannerText = document.getElementById("phase-banner-text")!;
const countdownEl = document.getElementById("countdown")!;
const chatStatusRound = document.getElementById("chat-status-round")!;
const chatStatusRole = document.getElementById("chat-status-role")!;
const readyBtn = document.getElementById("ready-btn") as HTMLButtonElement;
const nightActions = document.getElementById("night-actions")!;
const canvas = document.getElementById("room") as HTMLCanvasElement;
const shellIntro = document.getElementById("shell-intro")!;
const introSupport = document.getElementById("intro-support")!;
const shellOpenBackdrop = document.getElementById("shell-open-backdrop")!;
const shellMatch = document.getElementById("shell-match")!;
const introPlayBtn = document.getElementById("intro-play-btn") as HTMLButtonElement;
const introSettingsBtn = document.getElementById("intro-settings-btn") as HTMLButtonElement;
const introQuitBtn = document.getElementById("intro-quit-btn") as HTMLButtonElement;
const shellName = document.getElementById("shell-name")!;
const nameEntryInput = document.getElementById("name-entry-input") as HTMLInputElement;
const nameEntryError = document.getElementById("name-entry-error")!;
const nameEntryContinueBtn = document.getElementById("name-entry-continue-btn") as HTMLButtonElement;
const settingsDialog = document.getElementById("settings-dialog") as HTMLDialogElement;
const settingsForm = document.getElementById("settings-form") as HTMLFormElement;
const settingsDisplayNameInput = document.getElementById("settings-display-name") as HTMLInputElement;
const settingsNameError = document.getElementById("settings-name-error")!;
const settingsCancelBtn = document.getElementById("settings-cancel-btn") as HTMLButtonElement;
const settingsLobbyMusicMuted = document.getElementById(
  "settings-lobby-music-muted"
) as HTMLInputElement | null;
const matchMenuBtn = document.getElementById("match-menu-btn") as HTMLButtonElement;
const matchMenuDialog = document.getElementById("match-menu-dialog") as HTMLDialogElement;
const matchMenuResumeBtn = document.getElementById("match-menu-resume-btn") as HTMLButtonElement;
const matchMenuLeaveBtn = document.getElementById("match-menu-leave-btn") as HTMLButtonElement;
const matchLeaveDialog = document.getElementById("match-leave-dialog") as HTMLDialogElement;
const matchLeaveCancelBtn = document.getElementById("match-leave-cancel-btn") as HTMLButtonElement;
const matchLeaveConfirmBtn = document.getElementById("match-leave-confirm-btn") as HTMLButtonElement;
const shellLobby = document.getElementById("shell-lobby")!;
const shellCornerDock = document.getElementById("shell-corner-dock")!;
const shellChatStack = document.getElementById("shell-chat-stack")!;
const shellChatPanel = document.getElementById("shell-chat-panel")!;
const shellChatToggle = document.getElementById("shell-chat-toggle") as HTMLButtonElement;
const shellChatClose = document.getElementById("shell-chat-close") as HTMLButtonElement;
const shellChatLog = document.getElementById("shell-chat-log")!;
const shellChatInput = document.getElementById("shell-chat-input") as HTMLInputElement;
const shellChatNameHint = document.getElementById("shell-chat-name-hint")!;
const shellChatChannel = document.getElementById("shell-chat-channel")!;
const shellBackBtn = document.getElementById("shell-back-btn") as HTMLButtonElement;
const matchChatStack = document.getElementById("match-chat-stack")!;
const matchChatToggle = document.getElementById("match-chat-toggle") as HTMLButtonElement;
const matchChatLog = document.getElementById("match-chat-log")!;
const matchLiveChatPane = document.getElementById("match-live-chat-pane")!;
const matchGraveyardPane = document.getElementById("match-graveyard-pane")!;
const matchGraveyardLog = document.getElementById("match-graveyard-log")!;
const matchChatInput = document.getElementById("match-chat-input") as HTMLInputElement;
const matchChatChannel = document.getElementById("match-chat-channel")!;
const matchChatStatus = document.getElementById("match-chat-status")!;
const voteRail = document.getElementById("vote-rail")!;
const voteRailTitle = document.getElementById("vote-rail-title")!;
const abilityBtn = document.getElementById("ability-btn") as HTMLButtonElement;
const abilityPassBtn = document.getElementById("ability-pass-btn") as HTMLButtonElement;

let abilityArmed = false;
let abilityArmContextKey = "";

const lobbyList = document.getElementById("lobby-list")!;
const lobbyListMsg = document.getElementById("lobby-list-msg")!;
const lobbyListHint = document.getElementById("lobby-list-hint")!;
const lobbyWaitingPanel = document.getElementById("lobby-waiting-panel")!;
const lobbyWaitingCount = document.getElementById("lobby-waiting-count")!;
const lobbyWaitingRoster = document.getElementById("lobby-waiting-roster")!;
const matchStage = document.querySelector(".match-stage") as HTMLElement;
const voteSeatGrid = document.getElementById("vote-seat-grid")!;
const voteProgress = document.getElementById("vote-progress")!;
const voteProgressCount = document.getElementById("vote-progress-count")!;
const voteProgressTotal = document.getElementById("vote-progress-total")!;
const voteStatus = document.getElementById("vote-status")!;
const voteTallyPanel = document.getElementById("vote-tally")!;
const voteTallyList = document.getElementById("vote-tally-list")!;

let publicState: PublicEnvelope | null = null;
let privateState: PrivateEnvelope | null = null;
const matchTransport = createWebSocketMatchTransport({
  resolveWsUrl: (params) => {
    const q = new URLSearchParams();
    if (!params.lobbyId) throw new Error("lobbyId missing");
    q.set("lobbyId", params.lobbyId);
    if (params.playerToken) q.set("playerToken", params.playerToken);
    else if (params.embedDev && params.legacyMatchId)
      q.set("playerId", params.playerId ?? activePlayerId);
    const explicit = import.meta.env.VITE_WS_URL as string | undefined;
    if (explicit) return `${explicit}?${q.toString()}`;
    return `${wsOrigin()}/ws?${q.toString()}`;
  },
});
matchTransport.setListeners?.({
  onServerMessage: (msg) => handleMatchServerMessage(msg),
  onDisconnect: () => {
    appendLog("Disconnected from server");
  },
});

function getMatchSocket(): WebSocket | undefined {
  return matchTransport.getSocket();
}

function handleMatchServerMessage(msg: ServerMessage): void {
  if (msg.type === "state_snapshot") {
    publicState = msg;
    preloadSpritesForSnapshot(msg.seats);
    syncCantorFromSnapshot(msg);
    updateMatchGraveyardShell();
    render();
    if (msg.phase === "ended") {
      scheduleReturnToLobbyBrowserAfterMatchEnd();
    }
  } else if (msg.type === "private_state") {
    privateState = msg;
    syncPlayerJournalFromPrivate(msg);
    updateMatchGraveyardShell();
    render();
  } else if (msg.type === "cantor_line") {
    appendLog(msg.text);
  } else if (msg.type === "phase_tick") {
    if (publicState && publicState.phase === msg.phase) {
      if (msg.endsAtMs !== null && publicState.phase === "day") {
        if (publicState.day.subphase === "vote") {
          publicState.day.voteEndsAtMs = msg.endsAtMs;
        } else if (publicState.day.subphase === "hag_cast") {
          publicState.day.hagCastEndsAtMs = msg.endsAtMs;
        } else {
          publicState.day.discussionEndsAtMs = msg.endsAtMs;
        }
      }
      updateCountdown();
      updatePhaseBanner();
    }
  } else if (
    msg.type === "chat_line" &&
    (msg.channel === "lobby" || msg.channel === "coven")
  ) {
    appendChatLine("match", msg);
  } else if (msg.type === "chat_line" && msg.channel === "graveyard") {
    appendChatLine("graveyard", msg);
  } else if (msg.type === "error") {
    if (msg.code === "moderated_chat") {
      showChatBlockedFeedback();
    } else if (
      msg.code === "night_chat_muted" ||
      msg.code === "night_coven_listen_only"
    ) {
      appendLog(msg.message);
    } else {
      appendLog(`Error: ${msg.message}`);
    }
  }
}
let activeSessionToken: string | null = null;
let universalChatSocket: WebSocket | undefined;
let universalChatConnectInFlight: Promise<void> | null = null;
let chatChannel: ChatChannel = "universal";
let activeLobbyId = lobbyId;
let activePlayerToken = playerToken;
let activePlayerId = playerId;
let activeDisplayName = displayName ?? "";
let matchPlayerWasAlive = true;

let countdownTimer: ReturnType<typeof setInterval> | null = null;
let lastCantorLen = 0;
let lastPlayerJournalLen = 0;
let lastPlayerJournalDigest = "";
let matchEndReturnTimer: ReturnType<typeof setTimeout> | null = null;
/** Avoid re-scheduling return while viewing the same finished match */
let matchEndScheduledForId: string | null = null;

let currentShell: ShellView = "intro";

const roomStageBg = new Image();
roomStageBg.src = "/ui-kit/intro-room-bg.jpg";
roomStageBg.addEventListener("load", () => {
  if (publicState) render();
});

const TEEN_COLORS: Record<TeenId, string> = {
  T01: "#6b8cce",
  T02: "#e8a4c4",
  T03: "#a8d4a0",
  T04: "#f0c060",
  T05: "#c9a0dc",
  T06: "#80d0e0",
  T07: "#9080a8",
  T08: "#d08060",
  T09: "#e0b0d0",
  T10: "#a0a0a0",
  T11: "#b0c8e8",
  T12: "#606878",
};

type LobbySession = {
  lobbyId: string;
  playerToken: string;
  playerId: string;
  displayName: string;
};

function loadLobbySession(): LobbySession | null {
  try {
    const raw = sessionStorage.getItem("wh-lobby");
    if (!raw) return null;
    return JSON.parse(raw) as LobbySession;
  } catch {
    return null;
  }
}

function saveLobbySession(session: LobbySession): void {
  sessionStorage.setItem("wh-lobby", JSON.stringify(session));
}

function syncDisplayNameInputs(value: string): void {
  nameEntryInput.value = value;
  settingsDisplayNameInput.value = value;
}

function hasValidDisplayName(): boolean {
  return validateDisplayName(activeDisplayName).ok;
}

function persistDisplayName(name: string): void {
  for (const store of [localStorage, sessionStorage]) {
    try {
      store.setItem(LEGACY_DISPLAY_NAME_KEY, name);
      store.setItem(DISPLAY_NAME_STORAGE_KEY, name);
    } catch {
      /* ignore */
    }
  }
  const session = loadLobbySession();
  if (session) {
    saveLobbySession({ ...session, displayName: name });
  }
  updateShellChatCompose();
  syncUniversalChatForDisplayName();
}

function reconnectUniversalChat(): void {
  if (currentShell === "match") return;
  disconnectUniversalChat();
  ensureUniversalChat();
}

/** Ensure global chat knows the saved display name (connect URL or profile_update). */
function syncUniversalChatForDisplayName(): void {
  if (currentShell === "match") return;
  if (!hasValidDisplayName()) return;
  if (universalChatSocket?.readyState === WebSocket.OPEN) {
    if (!sendUniversalProfileUpdate(activeDisplayName)) {
      reconnectUniversalChat();
    }
    return;
  }
  ensureUniversalChat();
}

function sendUniversalProfileUpdate(name: string): boolean {
  if (universalChatSocket?.readyState !== WebSocket.OPEN) return false;
  universalChatSocket.send(
    JSON.stringify({ type: "profile_update", displayName: name } satisfies {
      type: "profile_update";
      displayName: string;
    })
  );
  return true;
}

function sendMatchProfileUpdate(name: string): void {
  if (getMatchSocket()?.readyState === WebSocket.OPEN && publicState?.phase === "lobby") {
    matchTransport.sendPayload({ type: "profile_update", displayName: name });
  }
}

async function pushDisplayNameToServer(name: string): Promise<void> {
  try {
    let sessionToken: string;
    try {
      sessionToken = await ensureGameSession();
    } catch {
      return;
    }
    await apiPost<{ ok: boolean }>("/api/profile/display-name", {
      displayName: name,
      playerId: activePlayerId,
      sessionToken,
    });
  } catch {
    /* moderated names are blocked client-side; network failures are non-fatal */
  }
}

/** Returns validated name or null */
function readAndCommitDisplayNameFrom(raw: string): string | null {
  const parsed = validateDisplayName(raw);
  if (!parsed.ok) return null;
  activeDisplayName = parsed.name;
  persistDisplayName(parsed.name);
  syncDisplayNameInputs(parsed.name);
  if (!sendUniversalProfileUpdate(parsed.name)) {
    reconnectUniversalChat();
  }
  sendMatchProfileUpdate(parsed.name);
  void pushDisplayNameToServer(parsed.name);
  return parsed.name;
}

function displayNameErrorHint(code: DisplayNameErrorCode | string): string {
  switch (code) {
    case "too_short":
      return "Name must be at least 2 characters.";
    case "too_long":
      return `Name must be at most ${DISPLAY_NAME_MAX} characters.`;
    case "invalid_chars":
      return "Use letters, numbers, spaces, hyphen, or underscore.";
    case "moderated":
      return "That name isn’t allowed. Choose another.";
    default:
      return `Enter a display name (2–${DISPLAY_NAME_MAX} characters).`;
  }
}

function updateShellChatCompose(): void {
  const canChat = hasValidDisplayName();
  shellChatInput.disabled = !canChat;
  shellChatNameHint.hidden = canChat;
  shellChatInput.placeholder = canChat ? "Global chat…" : "Set a name to chat…";
}

function wsOrigin(): string {
  const explicit = import.meta.env.VITE_WS_URL as string | undefined;
  if (explicit) {
    const u = new URL(explicit);
    return `${u.protocol}//${u.host}`;
  }
  const proto = location.protocol === "https:" ? "wss" : "ws";
  return `${proto}://${location.host}`;
}

function buildUniversalChatUrl(sessionToken: string): string {
  const explicit = import.meta.env.VITE_WS_URL as string | undefined;
  const q = new URLSearchParams();
  q.set("channel", "universal");
  q.set("sessionToken", sessionToken);
  if (hasValidDisplayName()) {
    q.set("displayName", activeDisplayName);
  }
  if (explicit) return `${explicit}?${q.toString()}`;
  return `${wsOrigin()}/ws?${q.toString()}`;
}

async function ensureGameSession(forceRefresh = false): Promise<string> {
  if (!forceRefresh) {
    try {
      const cached =
        activeSessionToken ?? sessionStorage.getItem(SESSION_TOKEN_STORAGE_KEY)?.trim();
      if (cached) {
        activeSessionToken = cached;
        return cached;
      }
    } catch {
      /* ignore */
    }
  } else {
    activeSessionToken = null;
    try {
      sessionStorage.removeItem(SESSION_TOKEN_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }
  const created = await apiPost<{
    sessionToken: string;
    playerId: string;
    displayName: string;
  }>("/api/auth/session", {
    platform: "web",
    displayName: hasValidDisplayName() ? activeDisplayName : "Pilgrim",
    playerId: activePlayerId,
  });
  activeSessionToken = created.sessionToken;
  activePlayerId = created.playerId;
  try {
    sessionStorage.setItem(SESSION_TOKEN_STORAGE_KEY, created.sessionToken);
    sessionStorage.setItem(PLAYER_ID_STORAGE_KEY, created.playerId);
  } catch {
    /* ignore */
  }
  return created.sessionToken;
}

function startCountdown(): void {
  if (countdownTimer) clearInterval(countdownTimer);
  countdownTimer = setInterval(updateCountdown, 250);
  updateCountdown();
}

function phaseEndsAtMs(): number | null {
  if (!publicState) return null;
  if (publicState.phase === "day") {
    return (
      publicState.day.voteEndsAtMs ??
      publicState.day.hagCastEndsAtMs ??
      publicState.day.discussionEndsAtMs ??
      null
    );
  }
  if (publicState.phase === "night") {
    return publicState.night.stepEndsAtMs ?? null;
  }
  return null;
}

function formatCountdown(msLeft: number): string {
  const totalSec = Math.max(0, Math.ceil(msLeft / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function updateCountdown(): void {
  const ends = phaseEndsAtMs();
  if (ends === null) {
    countdownEl.hidden = true;
    return;
  }
  const left = ends - Date.now();
  if (left <= 0) {
    countdownEl.textContent = "0:00";
    countdownEl.hidden = false;
    return;
  }
  countdownEl.textContent = formatCountdown(left);
  countdownEl.hidden = false;
}

function bannerForPhase(): string {
  if (!publicState) return "Connecting…";
  switch (publicState.phase) {
    case "lobby":
      return "Lobby";
    case "deal":
      return "Assigning the WITCH!";
    case "dawn":
      return "Dawn";
    case "night":
      return "NIGHT";
    case "day":
      if (publicState.day.subphase === "vote") return "VOTING";
      if (publicState.day.subphase === "hag_cast") return "Day - Village Hag";
      return "DAY";
    case "ended":
      return publicState.winner
        ? `Game over — ${publicState.winner.winner} win`
        : "Game over";
    default:
      return String(publicState.phase);
  }
}

type ShellView = "intro" | "name" | "lobby" | "match";

function updateShellBackButton(): void {
  shellBackBtn.disabled = false;
  switch (currentShell) {
    case "name":
      shellBackBtn.title = "Back to title";
      shellBackBtn.hidden = false;
      break;
    case "lobby":
      shellBackBtn.title = "Edit display name";
      shellBackBtn.hidden = false;
      break;
    case "intro":
    default:
      shellBackBtn.hidden = true;
      break;
  }
}

function showShell(view: ShellView): void {
  currentShell = view;
  shellIntro.hidden = view !== "intro";
  introSupport.hidden = view !== "intro";
  shellName.hidden = view !== "name";
  shellLobby.hidden = view !== "lobby";
  shellMatch.hidden = view !== "match";
  shellOpenBackdrop.hidden = view === "match";
  shellCornerDock.hidden = view === "match";
  toggleShellChat(false);
  shellChatStack.classList.remove("chat-open");
  const hash =
    view === "intro"
      ? "#shell-intro"
      : view === "name"
        ? "#shell-name"
        : view === "lobby"
          ? "#shell-lobby"
          : "#shell-match";
  if (location.hash !== hash) {
    history.replaceState(null, "", `${location.pathname}${location.search}${hash}`);
  }
  updateShellChatCompose();
  updateShellBackButton();
  syncLobbyMusicForShell(view);
  if (view !== "match") {
    syncUniversalChatForDisplayName();
  }
}

function showIntroShell(): void {
  showShell("intro");
  ensureUniversalChat();
}

function showNameShell(): void {
  showShell("name");
  nameEntryError.hidden = true;
  nameEntryInput.value = activeDisplayName;
  nameEntryInput.classList.remove("invalid");
  ensureUniversalChat();
  nameEntryInput.focus();
}

function showLobbyShell(): void {
  showShell("lobby");
  ensureUniversalChat();
  preloadDefaultCircleSprites();
  void refreshLobbyList();
}

function showMatchShell(): void {
  showShell("match");
  disconnectUniversalChat();
  matchPlayerWasAlive = true;
  setChatChannel("lobby");
  matchChatStack.classList.remove("chat-collapsed");
}

function toggleShellChat(open?: boolean): void {
  const wantOpen =
    open ?? !shellChatStack.classList.contains("chat-open");
  shellChatPanel.hidden = !wantOpen;
  shellChatStack.classList.toggle("chat-open", wantOpen);
  if (wantOpen && currentShell !== "match") {
    syncUniversalChatForDisplayName();
  }
}

function toggleMatchChat(open?: boolean): void {
  const wantOpen =
    open ?? matchChatStack.classList.contains("chat-collapsed");
  matchChatStack.classList.toggle("chat-collapsed", !wantOpen);
}

function setChatChannel(channel: ChatChannel): void {
  chatChannel = channel;
  const label =
    channel === "universal" ? "Global" : channel === "graveyard" ? "Graveyard" : "Lobby";
  shellChatChannel.textContent = label;
  if (currentShell === "match") {
    matchChatChannel.textContent = channel === "graveyard" ? "Graveyard" : "Chat";
  }
  shellChatInput.placeholder = channel === "universal" ? "Global chat…" : "Lobby chat…";
}

function clearShellChatLog(): void {
  shellChatLog.innerHTML = "";
}

function clearMatchChatLog(): void {
  lastPlayerJournalDigest = "";
  matchChatLog.innerHTML = "";
  matchGraveyardLog.innerHTML = "";
  matchPlayerWasAlive = true;
  lastPlayerJournalLen = 0;
}

function amAliveInMatch(): boolean {
  if (privateState && privateState.seatIndex !== null) {
    return privateState.alive;
  }
  const idx = privateState?.seatIndex;
  if (idx === null || idx === undefined || !publicState) return true;
  return publicState.seats[idx]?.alive ?? true;
}

function matchNightWitchCanChat(): boolean {
  return Boolean(
    publicState?.phase === "night" &&
      amAliveInMatch() &&
      privateState?.roleId === "witch"
  );
}

function matchNightCovenListenOnly(): boolean {
  return Boolean(
    publicState?.phase === "night" &&
      amAliveInMatch() &&
      privateState?.faction === "coven" &&
      privateState?.roleId !== "witch"
  );
}

function matchNightChatMuted(): boolean {
  return Boolean(
    publicState?.phase === "night" &&
      amAliveInMatch() &&
      !matchNightWitchCanChat()
  );
}

function updateMatchChatCompose(): void {
  const alive = amAliveInMatch();
  if (!alive) {
    matchChatInput.disabled = false;
    matchChatInput.placeholder = "Graveyard chat…";
    return;
  }
  if (matchNightWitchCanChat()) {
    matchChatInput.disabled = false;
    matchChatInput.placeholder = "Whisper to the other Witch…";
    return;
  }
  if (matchNightChatMuted()) {
    matchChatInput.disabled = true;
    matchChatInput.placeholder = matchNightCovenListenOnly()
      ? "Listen only — only Witches may whisper."
      : "The sanctum is silent — bow your heads.";
    return;
  }
  matchChatInput.disabled = false;
  matchChatInput.placeholder = "Say something…";
}

function updateMatchGraveyardShell(): void {
  const alive = amAliveInMatch();
  matchLiveChatPane.hidden = !alive;
  matchGraveyardPane.hidden = alive;
  if (!alive) voteRail.hidden = true;
  const showNightMuteHint = matchNightChatMuted();
  matchChatStatus.hidden = !alive && !showNightMuteHint;
  if (showNightMuteHint) {
    matchChatStatus.hidden = false;
    matchChatStatus.textContent = matchNightCovenListenOnly()
      ? "Night — you hear the Witches' whispers. Only they may send."
      : "Night — table chat is off until dawn.";
  }
  matchStage.classList.toggle("match-stage--spectator", !alive);
  updateMatchChatCompose();
  setChatChannel(alive ? "lobby" : "graveyard");
  if (matchPlayerWasAlive && !alive) {
    appendGraveyardLine({
      senderName: "Sanctum",
      text: "You died! You're in the graveyard.",
    });
  }
  matchPlayerWasAlive = alive;
}

function appendGraveyardLine(line: Pick<ChatLineMessage, "senderName" | "text">): void {
  const li = document.createElement("li");
  li.className = "chat-line chat-line--player chat-line--graveyard pixel-text";
  li.textContent = `${line.senderName}: ${line.text}`;
  matchGraveyardLog.appendChild(li);
  matchGraveyardLog.scrollTop = matchGraveyardLog.scrollHeight;
}

function appendChatLine(
  target: "shell" | "match" | "graveyard",
  line: Pick<ChatLineMessage, "senderName" | "text">
): void {
  const log =
    target === "shell"
      ? shellChatLog
      : target === "graveyard"
        ? matchGraveyardLog
        : matchChatLog;
  const li = document.createElement("li");
  li.className =
    target === "graveyard"
      ? "chat-line chat-line--player chat-line--graveyard pixel-text"
      : "chat-line chat-line--player pixel-text";
  li.textContent = `${line.senderName}: ${line.text}`;
  log.appendChild(li);
  log.scrollTop = log.scrollHeight;
  if (currentShell === "match" && (target === "match" || target === "graveyard")) {
    playIngameChatNotify();
  }
}

function disconnectUniversalChat(): void {
  universalChatSocket?.close();
  universalChatSocket = undefined;
}

function ensureUniversalChat(): void {
  if (currentShell === "match") return;
  if (universalChatSocket && universalChatSocket.readyState <= WebSocket.OPEN) return;
  if (universalChatConnectInFlight) return;
  universalChatConnectInFlight = openUniversalChat()
    .catch(() => {
      /* session or network — chat stays read-only until retry */
    })
    .finally(() => {
      universalChatConnectInFlight = null;
    });
}

async function openUniversalChat(retryOnAuth = true): Promise<void> {
  if (currentShell === "match") return;
  setChatChannel("universal");
  const sessionToken = await ensureGameSession();
  disconnectUniversalChat();
  const ws = new WebSocket(buildUniversalChatUrl(sessionToken));
  universalChatSocket = ws;
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data as string) as ServerMessage;
    if (msg.type === "chat_line" && msg.channel === "universal") {
      appendChatLine("shell", msg);
    } else if (msg.type === "error") {
      if (msg.code === "moderated_chat") showChatBlockedFeedback();
      else if (msg.code === "rate_limited") showChatRateLimitedFeedback();
      else if (msg.code === "display_name_required") {
        appendShellChatSystemLine("Set a display name to chat globally.");
      }
    }
  });
  ws.addEventListener("close", (ev) => {
    if (universalChatSocket !== ws) return;
    universalChatSocket = undefined;
    const reason = `${ev.reason}`;
    if (retryOnAuth && reason.includes("invalid_session")) {
      void (async () => {
        try {
          await ensureGameSession(true);
          await openUniversalChat(false);
        } catch {
          /* ignore */
        }
      })();
    }
  });
  await new Promise<void>((resolve, reject) => {
    ws.addEventListener("open", () => resolve(), { once: true });
    ws.addEventListener("error", () => reject(new Error("universal_ws_error")), {
      once: true,
    });
  });
  if (hasValidDisplayName()) {
    sendUniversalProfileUpdate(activeDisplayName);
  }
}

function appendShellChatSystemLine(message: string): void {
  const li = document.createElement("li");
  li.className = "chat-line chat-line--sanctum pixel-text";
  li.textContent = message;
  shellChatLog.appendChild(li);
  shellChatLog.scrollTop = shellChatLog.scrollHeight;
}

function showChatRateLimitedFeedback(): void {
  const message = "Sending too fast — wait a moment.";
  if (currentShell === "match") {
    appendLog(message);
    return;
  }
  const li = document.createElement("li");
  li.className = "chat-line chat-line--sanctum pixel-text";
  li.textContent = message;
  shellChatLog.appendChild(li);
  shellChatLog.scrollTop = shellChatLog.scrollHeight;
}

function showChatBlockedFeedback(): void {
  const message = "Message blocked — keep the circle civil.";
  if (currentShell === "match") {
    appendLog(message);
    return;
  }
  const li = document.createElement("li");
  li.className = "chat-line chat-line--sanctum pixel-text";
  li.textContent = message;
  shellChatLog.appendChild(li);
  shellChatLog.scrollTop = shellChatLog.scrollHeight;
}

function sendChat(text: string): void {
  const parsed = validateChatText(text);
  if (!parsed.ok) {
    if (parsed.code === "moderated") {
      showChatBlockedFeedback();
    }
    return;
  }
  if (chatChannel === "universal" && !hasValidDisplayName()) return;
  const payload = JSON.stringify({ type: "chat", text: parsed.text });
  if (chatChannel === "universal") {
    if (universalChatSocket?.readyState === WebSocket.OPEN) {
      universalChatSocket.send(payload);
    } else {
      const sendWhenOpen = () => {
        if (universalChatSocket?.readyState === WebSocket.OPEN) {
          universalChatSocket.send(payload);
        }
      };
      if (!universalChatConnectInFlight) {
        ensureUniversalChat();
      }
      const pendingConnect = universalChatConnectInFlight;
      if (pendingConnect) {
        void pendingConnect
          .then(sendWhenOpen)
          .catch(() => {
            appendShellChatSystemLine("Global chat is reconnecting — try again in a moment.");
          });
      } else {
        appendShellChatSystemLine("Global chat is offline — open chat again to retry.");
      }
    }
  } else if (
    (chatChannel === "lobby" || chatChannel === "graveyard") &&
    getMatchSocket()?.readyState === WebSocket.OPEN
  ) {
    matchTransport.sendPayload(JSON.parse(payload) as object);
  }
}

type LobbyListRow = {
  lobbyId: string;
  label: string;
  fillCount: number;
  required: number;
};

let selectedLobbyId: string | null = null;
let lobbyJoinInFlight = false;

async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${apiBase}${path}`);
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? res.statusText);
  return data;
}

async function tryJoinLobbyById(lobbyId: string): Promise<void> {
  if (lobbyJoinInFlight) return;
  if (!hasValidDisplayName()) {
    lobbyListMsg.textContent = "Set a display name first.";
    showNameShell();
    return;
  }
  lobbyJoinInFlight = true;
  lobbyListMsg.textContent = "Joining…";
  lobbyList.querySelectorAll<HTMLButtonElement>(".lobby-row").forEach((btn) => {
    btn.disabled = true;
  });
  try {
    await joinLobbyById(lobbyId, activeDisplayName);
  } catch (e) {
    lobbyListMsg.textContent = String(e);
    lobbyList.querySelectorAll<HTMLButtonElement>(".lobby-row").forEach((btn) => {
      btn.disabled = false;
    });
  } finally {
    lobbyJoinInFlight = false;
  }
}

async function refreshLobbyList(preferredLobbyId?: string | null): Promise<void> {
  const preferId = preferredLobbyId ?? selectedLobbyId;
  lobbyListMsg.textContent = "Loading lobbies…";
  lobbyListHint.hidden = true;
  lobbyList.innerHTML = "";
  selectedLobbyId = null;
  try {
    const data = await apiGet<{ lobbies: LobbyListRow[] }>("/api/lobbies?limit=10");
    if (!data.lobbies.length) {
      lobbyListMsg.textContent = "No open lobbies — check back soon or use Quick match when available.";
      return;
    }
    lobbyListMsg.textContent = "";
    lobbyListHint.hidden = false;
    for (const row of data.lobbies) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lobby-row";
      btn.setAttribute("role", "option");
      btn.dataset.lobbyId = row.lobbyId;
      btn.title = `Join ${row.label}`;
      const label = document.createElement("span");
      label.className = "lobby-row-label pixel-text";
      label.textContent = row.label;
      const fill = document.createElement("span");
      fill.className = "lobby-row-fill";
      fill.textContent = `${row.fillCount}/${row.required} players`;
      btn.append(label, fill);
      btn.addEventListener("click", () => {
        selectedLobbyId = row.lobbyId;
        lobbyList.querySelectorAll(".lobby-row").forEach((el) => el.classList.remove("selected"));
        btn.classList.add("selected");
        void tryJoinLobbyById(row.lobbyId);
      });
      li.appendChild(btn);
      lobbyList.appendChild(li);
    }
    const preferred = preferId
      ? lobbyList.querySelector<HTMLButtonElement>(
          `.lobby-row[data-lobby-id="${CSS.escape(preferId)}"]`
        )
      : null;
    const rowToSelect =
      preferred ?? lobbyList.querySelector<HTMLButtonElement>(".lobby-row");
    if (rowToSelect?.dataset.lobbyId) {
      selectedLobbyId = rowToSelect.dataset.lobbyId;
      rowToSelect.classList.add("selected");
    }
  } catch (e) {
    lobbyListMsg.textContent = String(e);
  }
}

function cancelMatchEndReturnTimer(): void {
  if (matchEndReturnTimer !== null) {
    clearTimeout(matchEndReturnTimer);
    matchEndReturnTimer = null;
  }
}

function cancelMatchEndReturn(): void {
  cancelMatchEndReturnTimer();
  matchEndScheduledForId = null;
}

const MATCH_END_RETURN_MS = 6_000;

function scheduleReturnToLobbyBrowserAfterMatchEnd(): void {
  if (!publicState || publicState.phase !== "ended") return;
  if (matchEndScheduledForId === publicState.matchId) return;
  cancelMatchEndReturnTimer();
  matchEndScheduledForId = publicState.matchId;
  appendLog("Returning to the lobby browser soon — pick another circle.");
  matchEndReturnTimer = setTimeout(() => {
    matchEndReturnTimer = null;
    returnToLobbyBrowserAfterMatchEnd();
  }, MATCH_END_RETURN_MS);
}

function returnToLobbyBrowserAfterMatchEnd(): void {
  cancelMatchEndReturn();
  const winner = publicState?.winner?.winner ?? null;
  void leaveMatchToLobbyBrowser().then(() => {
  lobbyListMsg.textContent = winner
    ? `Game over — ${winner} win. Choose a lobby to play again.`
  : "Choose a lobby to play again.";
  });
}

function leaveMatchExplicit(): void {
  matchMenuDialog.close();
  cancelMatchEndReturn();
  void leaveMatchToLobbyBrowser();
}

function clearLocalLobbySession(): void {
  activeLobbyId = null;
  activePlayerToken = null;
  try {
    sessionStorage.removeItem("wh-lobby");
  } catch {
    /* ignore */
  }
  const next = new URL(location.href);
  next.searchParams.delete("lobbyId");
  next.searchParams.delete("playerToken");
  next.searchParams.delete("matchId");
  history.replaceState(null, "", next.toString());
}

async function releaseLobbySeat(): Promise<void> {
  const lobbyId = activeLobbyId;
  const token = activePlayerToken;
  const pid = activePlayerId;
  if (!lobbyId || !pid) return;
  if (getMatchSocket()?.readyState === WebSocket.OPEN) {
    matchTransport.sendPayload({ type: "leave_match" });
    matchTransport.disconnect?.();
    clearLocalLobbySession();
    return;
  }
  try {
    await apiPost<{ ok: boolean }>(`/api/lobbies/${encodeURIComponent(lobbyId)}/leave`, {
      playerId: pid,
      playerToken: token ?? undefined,
    });
  } catch {
    /* already vacated or lobby gone */
  }
  clearLocalLobbySession();
}

async function leaveMatchToLobbyBrowser(): Promise<void> {
  cancelMatchEndReturn();
  await releaseLobbySeat();
  publicState = null;
  privateState = null;
  lastCantorLen = 0;
  lastPlayerJournalLen = 0;
  clearMatchChatLog();
  showLobbyShell();
}

function connect(): void {
  matchTransport.disconnect?.();
  if (!activeLobbyId) {
    showIntroShell();
    phaseBannerText.textContent = "Lobby";
    updateChatStatus();
    return;
  }
  if (!activePlayerToken && !(embedDev && legacyMatchId)) {
    showLobbyShell();
    phaseBannerText.textContent = "Lobby";
    updateChatStatus();
    selectedLobbyId = activeLobbyId;
    return;
  }

  showMatchShell();
  phaseBannerText.textContent = "Lobby";
  updateChatStatus("Waiting for players…");
  readyBtn.hidden = true;
  matchTransport.connectMatch?.({
    matchId: activeLobbyId,
    playerToken: activePlayerToken,
    displayName: activeDisplayName,
    playerId: activePlayerId,
  });
}

function syncCantorFromSnapshot(msg: PublicEnvelope): void {
  if (msg.cantorLog.length < lastCantorLen) {
    clearMatchChatLog();
    lastPlayerJournalLen = 0;
    lastCantorLen = 0;
  }
  if (msg.cantorLog.length > lastCantorLen) {
    for (let i = lastCantorLen; i < msg.cantorLog.length; i++) {
      const line = msg.cantorLog[i];
      if (shouldShowCantorLine(line)) appendLog(line, false);
    }
    lastCantorLen = msg.cantorLog.length;
  }
}

async function apiPost<T>(path: string, body?: object): Promise<T> {
  const res = await fetch(`${apiBase}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? res.statusText);
  return data;
}

async function joinLobbyById(id: string, name: string): Promise<void> {
  if (activeLobbyId === id && activePlayerToken) {
    preloadDefaultCircleSprites();
    showMatchShell();
    connect();
    return;
  }
  await releaseLobbySeat();
  preloadDefaultCircleSprites();
  showMatchShell();
  phaseBannerText.textContent = "Joining…";
  updateChatStatus("Connecting…");
  const joined = await apiPost<{
    lobbyId: string;
    playerId: string;
    playerToken: string;
    seatIndex: number;
  }>(`/api/lobbies/${encodeURIComponent(id)}/join`, {
    displayName: name,
    playerId: activePlayerId,
  });
  activeLobbyId = joined.lobbyId;
  activePlayerId = joined.playerId;
  activePlayerToken = joined.playerToken;
  activeDisplayName = name;
  saveLobbySession({
    lobbyId: joined.lobbyId,
    playerId: joined.playerId,
    playerToken: joined.playerToken,
    displayName: name,
  });
  const next = new URL(location.href);
  next.searchParams.set("lobbyId", joined.lobbyId);
  next.searchParams.set("playerToken", joined.playerToken);
  next.searchParams.delete("matchId");
  history.replaceState(null, "", next.toString());
  clearShellChatLog();
  clearMatchChatLog();
  setChatChannel("lobby");
  disconnectUniversalChat();
  connect();
}

introPlayBtn.addEventListener("click", () => {
  unlockLobbyMusic();
  if (hasValidDisplayName()) {
    showLobbyShell();
  } else {
    showNameShell();
  }
});

function commitNameEntry(): void {
  const parsed = validateDisplayName(nameEntryInput.value);
  if (!parsed.ok) {
    nameEntryInput.classList.add("invalid");
    nameEntryError.textContent = displayNameErrorHint(parsed.code);
    nameEntryError.hidden = false;
    nameEntryInput.focus();
    return;
  }
  nameEntryInput.classList.remove("invalid");
  nameEntryError.hidden = true;
  readAndCommitDisplayNameFrom(parsed.name);
  showLobbyShell();
}

nameEntryContinueBtn.addEventListener("click", () => commitNameEntry());
nameEntryInput.addEventListener("keydown", (ev) => {
  if (ev.key === "Enter") commitNameEntry();
});
nameEntryInput.addEventListener("input", () => {
  nameEntryInput.classList.remove("invalid");
  nameEntryError.hidden = true;
});

shellBackBtn.addEventListener("click", () => {
  switch (currentShell) {
    case "lobby":
      showNameShell();
      break;
    case "name":
      showIntroShell();
      break;
    default:
      break;
  }
});

matchMenuBtn.addEventListener("click", () => {
  matchMenuDialog.showModal();
});

matchMenuResumeBtn.addEventListener("click", () => {
  matchMenuDialog.close();
});

matchMenuLeaveBtn.addEventListener("click", () => {
  matchMenuDialog.close();
  matchLeaveDialog.showModal();
});

matchLeaveCancelBtn.addEventListener("click", () => {
  matchLeaveDialog.close();
  matchMenuDialog.showModal();
});

matchLeaveConfirmBtn.addEventListener("click", () => {
  matchLeaveDialog.close();
  leaveMatchExplicit();
});

introSettingsBtn.addEventListener("click", () => {
  settingsNameError.hidden = true;
  settingsDisplayNameInput.value = activeDisplayName;
  if (settingsLobbyMusicMuted) {
    settingsLobbyMusicMuted.checked = isLobbyMusicMuted();
  }
  settingsDialog.showModal();
});

settingsLobbyMusicMuted?.addEventListener("change", () => {
  setLobbyMusicMuted(settingsLobbyMusicMuted.checked);
});

settingsCancelBtn.addEventListener("click", () => {
  settingsDialog.close();
});

settingsForm.addEventListener("submit", (ev) => {
  ev.preventDefault();
  const parsed = validateDisplayName(settingsDisplayNameInput.value);
  if (!parsed.ok) {
    settingsNameError.textContent = displayNameErrorHint(parsed.code);
    settingsNameError.hidden = false;
    return;
  }
  readAndCommitDisplayNameFrom(parsed.name);
  settingsNameError.hidden = true;
  settingsDialog.close();
});

introQuitBtn.addEventListener("click", () => {
  if (window.confirm("Quit Witch Hunt?")) {
    window.close();
    location.href = "about:blank";
  }
});

shellChatToggle.addEventListener("click", () => {
  toggleShellChat();
});
shellChatClose.addEventListener("click", () => {
  toggleShellChat(false);
});

shellChatInput.addEventListener("keydown", (ev) => {
  if (ev.key === "Enter") {
    sendChat(shellChatInput.value);
    shellChatInput.value = "";
  }
});

matchChatInput.addEventListener("keydown", (ev) => {
  if (ev.key === "Enter") {
    sendChat(matchChatInput.value);
    matchChatInput.value = "";
  }
});

matchChatToggle.addEventListener("click", () => {
  toggleMatchChat();
});

function send(msg: object): void {
  matchTransport.sendPayload(msg);
}

readyBtn.addEventListener("click", () => {
  void Promise.resolve(matchTransport.sendReady()).then((res) => {
    if (res.ok) readyBtn.disabled = true;
  });
});


const SUPPRESSED_CANTOR_LINES = new Set(
  ["Speak your conscience.", "Speak your conscience"].map((s) => s.toLowerCase())
);

function shouldShowCantorLine(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  if (SUPPRESSED_CANTOR_LINES.has(t.toLowerCase())) return false;
  return true;
}

/** Phase narration + errors — same feed as player chat in-match (v1 unified window). */
function appendLog(text: string, scroll = true): void {
  if (!shouldShowCantorLine(text)) return;
  const trimmed = text.trim();
  const last = matchChatLog.lastElementChild;
  if (last?.classList.contains("chat-line--sanctum") && last.textContent === trimmed) {
    return;
  }
  const li = document.createElement("li");
  li.className = "chat-line chat-line--sanctum pixel-text";
  li.textContent = trimmed;
  matchChatLog.appendChild(li);
  if (scroll) {
    matchChatLog.scrollTop = matchChatLog.scrollHeight;
  }
}

/** Role briefings + voting reminders — only you see these in the match chat. */
function appendJournalLine(text: string, scroll = true): void {
  const trimmed = text.trim();
  const last = matchChatLog.lastElementChild;
  if (last?.classList.contains("chat-line--journal") && last.textContent === trimmed) {
    return;
  }
  const li = document.createElement("li");
  li.className = "chat-line chat-line--journal pixel-text";
  li.textContent = trimmed;
  matchChatLog.appendChild(li);
  if (scroll) {
    matchChatLog.scrollTop = matchChatLog.scrollHeight;
  }
}

function syncPlayerJournalFromPrivate(msg: PrivateEnvelope): void {
  const lines = msg.playerJournal ?? [];
  const digest = lines.join("\n");
  if (digest !== lastPlayerJournalDigest) {
    clearMatchChatLog();
    lastCantorLen = 0;
    lastPlayerJournalLen = 0;
    lastPlayerJournalDigest = digest;
    if (publicState) {
      syncCantorFromSnapshot(publicState);
    }
    for (const line of lines) {
      appendJournalLine(line, false);
    }
    matchChatLog.scrollTop = matchChatLog.scrollHeight;
    lastPlayerJournalLen = lines.length;
    return;
  }
  for (let i = lastPlayerJournalLen; i < lines.length; i++) {
    appendJournalLine(lines[i]!);
  }
  lastPlayerJournalLen = lines.length;
}

/** Power roles / “deputies” — light brown in chat (v1). */
const DEPUTY_ROLE_IDS = new Set<RoleId>([
  "herbalist",
  "seer",
  "constable",
  "witchfinder",
  "elder",
  "confessor",
  "binder",
  "village_hag",
]);

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function roleChatToneClass(roleId: RoleId, faction: Faction): string {
  if (faction === "coven") return "chat-role--killer";
  if (DEPUTY_ROLE_IDS.has(roleId)) return "chat-role--deputy";
  return "chat-role--pilgrim";
}

function updateChatStatus(lobbyHint?: string): void {
  if (!publicState || publicState.phase === "lobby") {
    const lore = publicState?.lobby.semiOpenHint ?? "";
    chatStatusRound.textContent = lobbyHint ?? lore;
    chatStatusRound.hidden = !chatStatusRound.textContent;
    if (privateState?.roleId) {
      const label = ROLE_DISPLAY[privateState.roleId] ?? privateState.roleId;
      const faction = privateState.faction ?? "pilgrim";
      chatStatusRole.innerHTML = `Your role is <span class="${roleChatToneClass(privateState.roleId, faction)}">${escapeHtml(label)}</span>`;
      chatStatusRole.hidden = false;
    } else {
      chatStatusRole.textContent =
        "Your role is hidden until deal (deck may include a Minister — that is not your assignment yet).";
      chatStatusRole.hidden = false;
    }
    chatStatusRole.className = "chat-line chat-line--status pixel-text";
    return;
  }

  let roundLine: string;
  if (publicState.phase === "day") {
    const dayNum = publicState.voteDayNumber <= 1 ? 1 : publicState.voteDayNumber;
    if (publicState.day.subphase === "discussion" && publicState.voteDayNumber === 0) {
      roundLine = "Day 1 — Introduction";
    } else if (publicState.day.subphase === "vote") {
      roundLine = `Day ${dayNum} — Vote the witch`;
    } else if (publicState.day.subphase === "hag_cast") {
      roundLine = `Day ${dayNum} — Village Hag cast-out`;
    } else {
      roundLine = `Day ${dayNum}`;
    }
  } else if (publicState.phase === "night") {
    roundLine = `Night ${publicState.nightNumber}`;
  } else {
    roundLine = `Round ${publicState.round}`;
  }
  if (publicState.winner) {
    roundLine += ` — ${publicState.winner.winner} win`;
  }
  chatStatusRound.textContent = roundLine;
  chatStatusRound.hidden = false;
  chatStatusRound.className = "chat-line chat-line--status pixel-text";

  if (!privateState?.roleId) {
    chatStatusRole.textContent = "Your role is being assigned…";
    chatStatusRole.hidden = false;
    chatStatusRole.className = "chat-line chat-line--status pixel-text";
    return;
  }

  const label = ROLE_DISPLAY[privateState.roleId] ?? privateState.roleId;
  const faction = privateState.faction ?? "pilgrim";
  const tone = roleChatToneClass(privateState.roleId, faction);
  let roleHtml = `Your role is <span class="${tone}">${escapeHtml(label)}</span>`;
  if (privateState.night.seerResult) {
    const t = privateState.night.seerResult;
    roleHtml += ` · Seer hint (${seatLabel(t.targetSeatIndex)}): ${escapeHtml(t.hint)}`;
  }
  chatStatusRole.innerHTML = roleHtml;
  chatStatusRole.hidden = false;
  chatStatusRole.className = "chat-line chat-line--status pixel-text";
}

function renderNight(): void {
  nightActions.innerHTML = "";
  nightActions.hidden = true;
  if (!amAliveInMatch()) return;
  if (!publicState || publicState.phase !== "night" || !privateState) return;

  const { roleId, night } = privateState;
  if (!roleId) return;

  if (roleId === "false_witness") {
    nightActions.hidden = false;
    const h = document.createElement("h3");
    h.className = "pixel-text";
    h.textContent = "False Witness";
    nightActions.appendChild(h);
    const p = document.createElement("p");
    p.className = "muted pixel-text";
    p.textContent =
      "Listen on coven chat — you cannot see the witches or join the kill vote.";
    nightActions.appendChild(p);
  }

  if (night.covenAllySeatIndices.length && night.legalTargets.length === 0) {
    nightActions.hidden = false;
    const h = document.createElement("h3");
    h.className = "pixel-text";
    h.textContent = "Coven";
    nightActions.appendChild(h);
    const p = document.createElement("p");
    p.className = "muted pixel-text";
    const names = night.covenAllySeatIndices.map((i) => seatLabel(i)).join(", ");
    p.textContent = `Allies: ${names}`;
    nightActions.appendChild(p);
  }

  if (night.ministerNote) {
    nightActions.hidden = false;
    const note = document.createElement("p");
    note.className = "muted pixel-text";
    note.textContent = night.ministerNote;
    nightActions.appendChild(note);
  }

  if (night.seerResult) {
    nightActions.hidden = false;
    const reveal = document.createElement("p");
    reveal.className = "muted pixel-text";
    reveal.textContent = `Vision (${seatLabel(night.seerResult.targetSeatIndex)}): ${night.seerResult.hint}`;
    nightActions.appendChild(reveal);
  }
  if (privateState.confessor?.hintResult) {
    nightActions.hidden = false;
    const c = privateState.confessor.hintResult;
    const reveal = document.createElement("p");
    reveal.className = "muted pixel-text";
    reveal.textContent = `Confession (${seatLabel(c.targetSeatIndex)}): ${c.hint}`;
    nightActions.appendChild(reveal);
  }
  if (privateState.confessor?.revealedConfessor) {
    nightActions.hidden = false;
    const r = privateState.confessor.revealedConfessor;
    const teen = TEEN_DISPLAY_NAMES[r.teenId] ?? r.teenId;
    const reveal = document.createElement("p");
    reveal.className = "muted pixel-text";
    reveal.textContent = `Someone confessed to you — face: ${teen} (${seatLabel(r.confessorSeatIndex)}).`;
    nightActions.appendChild(reveal);
  }
}

function isCovenKillVotingActive(): boolean {
  return Boolean(
    publicState?.phase === "night" &&
      publicState.night.covenKillActive &&
      privateState?.faction === "coven" &&
      privateState.voteAbility.ability.available &&
      !privateState.voteAbility.ability.submitted,
  );
}

function syncAbilityArmContext(): void {
  if (!privateState?.voteAbility) return;
  const nightKey =
    publicState?.phase === "night"
      ? `r${publicState.round}:${publicState.night?.stepEndsAtMs ?? ""}`
      : (privateState.night?.stepId ?? "");
  const key = `${publicState?.phase ?? ""}:${publicState?.day?.subphase ?? ""}:${nightKey}:${privateState.voteAbility.ability.submitted}`;
  if (key !== abilityArmContextKey) {
    abilityArmContextKey = key;
    abilityArmed = isCovenKillVotingActive();
  }
}

function dispatchAbilityTarget(targetSeatIndex: number): void {
  const submit = privateState?.voteAbility.ability.submit;
  if (!submit) return;
  abilityArmed = false;
  if (submit.kind === "night_action") {
    send({
      type: "night_action",
      stepId: submit.stepId,
      action: { kind: "target", seatIndex: targetSeatIndex },
    });
  } else if (submit.kind === "witch_hunter_vote") {
    send({ type: "witch_hunter_vote", targetSeatIndex });
  } else if (submit.kind === "hag_cast_out") {
    send({ type: "hag_cast_out", targetSeatIndex });
  }
}

function dispatchAbilityPass(): void {
  const ab = privateState?.voteAbility.ability;
  if (!ab?.canPass || !ab.submit) return;
  abilityArmed = false;
  if (ab.submit.kind === "night_action") {
    send({
      type: "night_action",
      stepId: ab.submit.stepId,
      action: { kind: "pass" },
    });
  } else if (ab.submit.kind === "hag_cast_out") {
    send({ type: "hag_cast_out", targetSeatIndex: null });
  }
}

function renderVoteAbilityPanel(): void {
  voteSeatGrid.innerHTML = "";
  voteRail.hidden = true;
  abilityBtn.hidden = true;
  abilityPassBtn.hidden = true;
  abilityBtn.onclick = null;
  abilityPassBtn.onclick = null;
  voteTallyPanel.hidden = true;
  voteTallyList.innerHTML = "";
  voteStatus.textContent = "";

  if (!amAliveInMatch() || !publicState || !privateState?.voteAbility) return;
  syncAbilityArmContext();

  const panel = privateState.voteAbility;
  if (
    publicState.phase === "day" &&
    publicState.day.subphase === "hag_cast" &&
    privateState?.roleId !== "village_hag"
  ) {
    voteRail.hidden = true;
    voteStatus.textContent =
      "The vote has ended. Only the Village Hag acts — night follows after cast-out.";
    return;
  }

  if (!panel.panelVisible) return;

  voteRail.hidden = false;
  const { circleVote, ability } = panel;
  const meIdx = privateState.seatIndex;

  if (publicState.phase === "night") {
    voteRailTitle.textContent = "SANCTUM — NIGHT";
  } else if (publicState.day.subphase === "hag_cast") {
    voteRailTitle.textContent = "VILLAGE HAG";
  } else if (publicState.day.subphase === "vote") {
    voteRailTitle.textContent = "VOTE THE WITCH!";
  } else {
    voteRailTitle.textContent = "CIRCLE";
  }

  if (ability.showButton) {
    abilityBtn.hidden = false;
    abilityBtn.textContent = ability.label;
    abilityBtn.title = ability.description;
    const spent = ability.exhausted || ability.submitted;
    abilityBtn.disabled = spent || (!ability.available && !abilityArmed);
    const needsArm =
      ability.available && !spent && !abilityArmed;
    abilityBtn.classList.toggle("ability-btn--no-power", ability.exhausted && !ability.submitted);
    abilityBtn.classList.toggle("ability-btn--ready", needsArm);
    abilityBtn.classList.toggle("ability-btn--armed", abilityArmed && ability.available);
    abilityBtn.classList.toggle("ability-btn--spent", spent);
    abilityBtn.setAttribute("aria-pressed", String(abilityArmed && ability.available));
    if (ability.available) {
      abilityBtn.onclick = () => {
        if (abilityArmed) {
          abilityArmed = false;
        } else {
          abilityArmed = true;
          send({ type: "ability_arm" });
        }
        renderVoteAbilityPanel();
      };
    }
    if (ability.canPass && ability.available && abilityArmed) {
      abilityPassBtn.hidden = false;
      abilityPassBtn.textContent = ability.passLabel ?? "Pass";
      abilityPassBtn.onclick = () => dispatchAbilityPass();
    }
  }

  const tally = publicState.day?.lastVoteTally;
  if (
    publicState.phase === "day" &&
    publicState.day.subphase === "vote" &&
    tally &&
    Object.keys(tally).length > 0
  ) {
    voteTallyPanel.hidden = false;
    for (const [seatStr, count] of Object.entries(tally)) {
      const idx = Number(seatStr);
      const li = document.createElement("li");
      li.textContent = `${seatLabel(idx)}: ${count} vote${count === 1 ? "" : "s"}`;
      voteTallyList.appendChild(li);
    }
  }

  if (publicState.phase === "day" && publicState.day.subphase === "vote") {
    const voteTotal = publicState.lobby.required;
    const votesSubmitted = publicState.day.votesSubmitted ?? 0;
    voteProgressCount.textContent = String(votesSubmitted);
    voteProgressTotal.textContent = String(voteTotal);
    voteProgress.setAttribute(
      "aria-label",
      `${votesSubmitted} of ${voteTotal} voted`
    );
  } else if (
    publicState.phase === "night" &&
    privateState.faction === "coven" &&
    publicState.night?.covenKillActive
  ) {
    voteProgressCount.textContent = String(publicState.night.covenVotesSubmitted);
    voteProgressTotal.textContent = String(publicState.night.covenVotesEligible);
  } else {
    voteProgressCount.textContent = "—";
    voteProgressTotal.textContent = "—";
  }

  if (!privateState.alive) {
    voteStatus.textContent = "You cannot act.";
  } else if (isCovenKillVotingActive()) {
    voteStatus.textContent = "Tap a portrait to mark your coven kill vote.";
  } else if (abilityArmed && ability.available) {
    voteStatus.textContent = `Ability armed — tap a portrait to use ${ability.label}.`;
  } else if (privateState.day.voteBound) {
    voteStatus.textContent =
      "You are bound — you cannot vote or use night powers until dawn.";
  } else if (privateState.day.voteSilenced) {
    voteStatus.textContent = "You are silenced — you may speak, but cannot vote today.";
  } else if (circleVote.active && !circleVote.locked) {
    voteStatus.textContent =
      publicState.phase === "day" && publicState.day.subphase === "vote"
        ? "Tap a portrait to cast your vote."
        : "Tap a portrait to vote.";
  } else if (circleVote.active && circleVote.locked) {
    voteStatus.textContent =
      circleVote.myTarget !== null
        ? `Your vote: ${seatLabel(circleVote.myTarget)}`
        : "Vote locked.";
  } else if (ability.submitted && ability.myTarget !== null) {
    voteStatus.textContent = `Your ${ability.label}: ${seatLabel(ability.myTarget)}`;
  } else if (ability.showButton && ability.available && !abilityArmed && !ability.exhausted && !ability.submitted) {
    voteStatus.textContent = `Tap ${ability.label} (glowing) to arm — then tap a portrait${ability.canPass ? " or Pass" : ""}.`;
  } else {
    voteStatus.textContent = "";
  }

  const seats = [...publicState.seats].sort((a, b) => a.seatIndex - b.seatIndex);
  for (const seat of seats) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "vote-tile";

    const displaySeat = displaySeatIndex(seat.seatIndex);
    const teenId = seat.teenId as TeenId | null;
    if (teenId && seat.alive && seat.playerId) {
      const img = document.createElement("img");
      img.className = "pixel-art vote-tile-face";
      img.alt = seatLabel(seat.seatIndex);
      img.src = `/${teenSpriteKey(teenId, displaySeat)}`;
      img.loading = "lazy";
      btn.appendChild(img);
    }

    const covenKillPick = isCovenKillVotingActive();
    const abilityTarget =
      ability.available &&
      ability.legalTargets.includes(seat.seatIndex) &&
      (abilityArmed || covenKillPick);
    const canCircleVote =
      circleVote.active &&
      !circleVote.locked &&
      circleVote.legalTargets.includes(seat.seatIndex);

    const greyPortrait = false;

    if (!seat.alive || !seat.playerId || !seat.teenId) {
      btn.classList.add("vote-tile--empty");
      btn.disabled = true;
    } else if (seat.seatIndex === meIdx) {
      btn.classList.add("vote-tile--self");
      btn.disabled = true;
    } else if (greyPortrait) {
      btn.classList.add("vote-tile--greyed");
      btn.disabled = true;
    } else if (
      ability.submitted &&
      ability.myTarget === seat.seatIndex
    ) {
      btn.classList.add("vote-tile--chosen");
      btn.disabled = true;
    } else if (
      circleVote.locked &&
      circleVote.myTarget === seat.seatIndex
    ) {
      btn.classList.add("vote-tile--chosen");
      btn.disabled = true;
    } else if (canCircleVote) {
      btn.classList.add("vote-tile--vote-target");
      btn.disabled = false;
      btn.onclick = () => {
        playMenuClick();
        send({ type: "day_vote", targetSeatIndex: seat.seatIndex });
      };
    } else if (abilityTarget) {
      btn.classList.add("vote-tile--ability-target");
      btn.disabled = false;
      btn.onclick = () => {
        playMenuClick();
        dispatchAbilityTarget(seat.seatIndex);
      };
    } else if (covenKillPick && !seat.alive) {
      btn.classList.add("vote-tile--empty");
      btn.disabled = true;
    } else {
      btn.classList.add("vote-tile--greyed");
      btn.disabled = true;
    }

    voteSeatGrid.appendChild(btn);
  }
}

function seatLabel(seatIndex: number): string {
  const s = publicState?.seats[seatIndex];
  if (!s?.teenId) return `#${seatIndex}`;
  const name = TEEN_DISPLAY_NAMES[s.teenId] ?? s.teenId;
  return s.displayName ? `${name} (${s.displayName})` : name;
}

function defaultDisplayNameForSeat(pid: string): string {
  const p = validateDisplayName(`Pilgrim ${pid.slice(-4)}`);
  return p.ok ? p.name : "Pilgrim";
}

const teenSpriteCache = new Map<string, HTMLImageElement>();

function preloadDefaultCircleSprites(): void {
  for (let displaySeat = 1; displaySeat <= 8; displaySeat++) {
    loadTeenSpriteAsset(teenSpriteKey("T01", displaySeat));
  }
}

function preloadSpritesForSnapshot(seats: PublicEnvelope["seats"]): void {
  for (const seat of seats) {
    if (!seat.playerId) continue;
    const teenId = (seat.teenId ?? "T01") as TeenId;
    const displaySeat = displaySeatIndex(seat.seatIndex);
    loadTeenSpriteAsset(teenSpriteKey(teenId, displaySeat));
    loadTeenSpriteAsset(teenSilhouetteKey(teenId, displaySeat));
  }
}

function loadTeenSpriteAsset(path: string): HTMLImageElement {
  let img = teenSpriteCache.get(path);
  if (!img) {
    const el = new Image();
    el.decoding = "async";
    el.src = `/${path}`;
    el.onload = () => {
      void el.decode().then(() => renderCircle()).catch(() => renderCircle());
    };
    el.onerror = () => {
      el.dataset.loadFailed = "1";
      renderCircle();
    };
    teenSpriteCache.set(path, el);
    img = el;
  }
  return img;
}

function teenSpriteDrawable(img: HTMLImageElement): boolean {
  return img.dataset.loadFailed !== "1" && img.complete && img.naturalWidth > 0;
}

/** Night silhouettes are often absent in builds; prefer day art when silhouette is missing. */
function spriteForSeatDraw(
  teenId: TeenId,
  displaySeat: number,
  isNight: boolean,
  isMe: boolean,
): HTMLImageElement {
  const dayKey = teenSpriteKey(teenId, displaySeat);
  const day = loadTeenSpriteAsset(dayKey);
  if (!isNight || isMe) return day;
  const silKey = teenSilhouetteKey(teenId, displaySeat);
  const sil = loadTeenSpriteAsset(silKey);
  if (teenSpriteDrawable(sil)) return sil;
  return day;
}

function drawCanvasNametag(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  alive: boolean
): void {
  const fontSize = 11;
  ctx.font = `bold ${fontSize}px "Courier New", ui-monospace, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#120c18";
  ctx.fillStyle = alive ? "#f5ebe0" : "#7a7380";
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

function renderCircle(): void {
  const ctx = canvas.getContext("2d");
  if (!ctx || !publicState) return;
  const w = canvas.width;
  const h = canvas.height;
  if (roomStageBg.complete && roomStageBg.naturalWidth > 0) {
    const iw = roomStageBg.naturalWidth;
    const ih = roomStageBg.naturalHeight;
    const bg = stageBackgroundCoverRect(w, h, iw, ih);
    ctx.drawImage(
      roomStageBg,
      bg.sx,
      bg.sy,
      bg.sw,
      bg.sh,
      bg.dx,
      bg.dy,
      bg.dw,
      bg.dh,
    );
  } else {
    ctx.fillStyle = "#0f0c14";
    ctx.fillRect(0, 0, w, h);
  }
  const isNight = publicState.phase === "night";
  const iw = roomStageBg.naturalWidth > 0 ? roomStageBg.naturalWidth : w;
  const ih = roomStageBg.naturalHeight > 0 ? roomStageBg.naturalHeight : h;
  const spriteH = Math.round(h * 0.132);

  let drewSprites = false;

  const inLobby = publicState.phase === "lobby";

  for (let i = 0; i < publicState.seats.length; i++) {
    const seat = publicState.seats[i];
    if (inLobby) {
      if (!seat?.teenId && !seat?.playerId) continue;
    } else if (!seat?.playerId) {
      continue;
    }
    if (!seat.alive) continue;
    const engineSeat = seat.seatIndex ?? i;
    const { x, y, displaySeat } = stageSeatPixel(engineSeat, w, h, iw, ih);
    const teenId = (seat.teenId ?? "T01") as TeenId;
    const isMe = seat.seatIndex === privateState?.seatIndex;
    const sprite = spriteForSeatDraw(teenId, displaySeat, isNight, isMe);
    const spriteReady = teenSpriteDrawable(sprite);

    let sh = spriteH;
    let spriteTopY = y - sh;
    if (spriteReady) {
      drewSprites = true;
      const ratio = spriteH / sprite.naturalHeight;
      const sw = Math.round(sprite.naturalWidth * ratio);
      sh = spriteH;
      const drawX = x - sw / 2;
      const drawY = y - sh;
      spriteTopY = drawY;
      ctx.drawImage(sprite, drawX, drawY, sw, sh);
    } else {
      let fill = TEEN_COLORS[teenId] ?? "#888";
      if (isNight && !isMe) fill = "#1a1a1a";
      ctx.beginPath();
      ctx.arc(x, y - spriteH * 0.45, 22, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.fillStyle = "#eee";
      ctx.font = "10px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(seat.teenId ?? "", x, y - spriteH * 0.45 + 4);
    }
    const nametag =
      seat.displayName?.trim() ||
      (seat.playerId ? defaultDisplayNameForSeat(seat.playerId) : "");
    if (nametag) {
      const tagY = spriteTopY - 6;
      drawCanvasNametag(ctx, nametag.slice(0, DISPLAY_NAME_MAX), x, tagY, true);
    }
  }

  if (!drewSprites) {
    ctx.fillStyle = "#9a8fa8";
    ctx.font = "12px sans-serif";
    ctx.fillText("Stub room — Pixel Lab sprites replace circles", w / 2, h - 12);
  }
}

function updatePhaseBanner(): void {
  phaseBannerText.textContent = bannerForPhase();
}

function renderWaitingLobby(): void {
  if (!publicState || publicState.phase !== "lobby") {
    lobbyWaitingPanel.hidden = true;
    lobbyWaitingRoster.innerHTML = "";
    matchStage.classList.remove("match-stage--dimmed");
    return;
  }
  const { fillCount, required } = publicState.lobby;
  lobbyWaitingPanel.hidden = false;
  matchStage.classList.add("match-stage--dimmed");
  lobbyWaitingCount.textContent = `${fillCount} / ${required}`;
  phaseBannerText.textContent = "WAITING";
  lobbyWaitingRoster.innerHTML = "";
  for (const seat of publicState.seats) {
    if (!seat.playerId) continue;
    const li = document.createElement("li");
    const tag =
      seat.displayName?.trim() ||
      defaultDisplayNameForSeat(seat.playerId);
    const you =
      seat.seatIndex === privateState?.seatIndex ? " (you)" : "";
    li.textContent = `${tag}${you}`;
    lobbyWaitingRoster.appendChild(li);
  }
  updateChatStatus(
    fillCount < required
      ? `${required - fillCount} more to start`
      : "Assigning the WITCH!"
  );
}

function render(): void {
  if (!publicState) return;
  updatePhaseBanner();
  startCountdown();
  renderWaitingLobby();
  if (publicState.phase === "lobby") {
    readyBtn.hidden = true;
    updateChatStatus();
    renderCircle();
    return;
  }
  readyBtn.hidden = true;
  updateChatStatus();
  renderNight();
  renderVoteAbilityPanel();
  updateMatchGraveyardShell();
  renderCircle();
}

updateMatchChatCompose();
if (hasValidDisplayName()) {
  syncDisplayNameInputs(activeDisplayName);
} else {
  syncDisplayNameInputs("");
}
updateShellChatCompose();
try {
  sessionStorage.setItem(PLAYER_ID_STORAGE_KEY, activePlayerId);
} catch {
  /* ignore */
}
function runVoteUiPreview(): boolean {
  if (params.get("previewVote") !== "1") return false;
  const previewTeens: TeenId[] = [
    "T01",
    "T02",
    "T03",
    "T04",
    "T05",
    "T06",
    "T07",
    "T08",
  ];
  publicState = {
    type: "state_snapshot",
    matchId: "preview",
    phase: "day",
    round: 2,
    voteDayNumber: 2,
    nightNumber: 1,
    nightStepId: null,
    seats: previewTeens.map((teenId, seatIndex) => ({
      seatIndex,
      playerId: `preview-${seatIndex}`,
      displayName: TEEN_DISPLAY_NAMES[teenId],
      teenId,
      alive: true,
      castOutBeyondThreshold: false,
      revealedRoleId: null,
      ready: true,
    })),
    cantorLog: ["Everyone is seated."],
    winner: null,
    lobby: {
      fillCount: 8,
      readyCount: 8,
      required: 8,
      semiOpenHint: "",
    },
    day: {
      subphase: "vote",
      discussionEndsAtMs: null,
      voteEndsAtMs: Date.now() + 45_000,
      votesSubmitted: 3,
      votesEligible: 8,
      lastVoteTally: null,
      witchHunterVoteOpen: false,
      hagCastOpen: false,
      hagCastEndsAtMs: null,
    },
    night: {
      covenKillActive: false,
      covenVotesSubmitted: 0,
      covenVotesEligible: 0,
      stepEndsAtMs: null,
    },
  };
  privateState = {
    type: "private_state",
    seatIndex: 0,
    alive: true,
    roleId: "wayfarer",
    faction: "pilgrim",
    teenId: "T01",
    night: {
      stepId: null,
      legalTargets: [],
      canPass: false,
      covenAllySeatIndices: [],
      seerResult: null,
      ministerNote: null,
      covenKillVoteLocked: false,
      myCovenKillTarget: null,
    },
    day: {
      voteLocked: false,
      myVoteTarget: null,
      voteSilenced: false,
      voteBound: false,
    },
    witchHunter: { canTakeShot: false, shotUsed: false },
    villageHag: {
      canCastOut: false,
      castLocked: false,
      castConsumed: false,
      legalTargets: [],
      myCastTarget: null,
    },
    playerJournal: [],
    confessor: { hintResult: null, revealedConfessor: null },
    voteAbility: {
      panelVisible: true,
      portraitsGreyed: false,
      circleVote: {
        active: true,
        locked: false,
        myTarget: null,
        legalTargets: [1, 2, 3, 4, 5, 6, 7],
      },
      ability: {
        showButton: false,
        label: "Ability",
        description: "",
        available: false,
        exhausted: true,
        submitted: false,
        legalTargets: [],
        canPass: false,
        passLabel: null,
        submit: null,
        myTarget: null,
      },
    },
  };
  activeDisplayName = "Preview";
  showShell("match");
  matchChatStack.classList.remove("chat-collapsed");
  clearMatchChatLog();
  lastCantorLen = 0;
  lastPlayerJournalLen = 0;
  render();
  syncCantorFromSnapshot(publicState);
  return true;
}

const introVersionEl = document.getElementById("intro-version-code");
if (introVersionEl) {
  introVersionEl.textContent = `v${CLIENT_VERSION}`;
}

installShellButtonClickSounds();
installLobbyMusicGestureUnlock();

if (playerToken && lobbyId) {
  connect();
} else if (runVoteUiPreview()) {
  /* dev vote UI preview */
} else {
  showIntroShell();
  if (hasValidDisplayName()) {
    reconnectUniversalChat();
  } else {
    ensureUniversalChat();
  }
}