/**
 * One active Witch Hunt client per browser profile (localStorage).
 * Secondary tabs show a blocking overlay instead of joining as another player.
 */

const LEADER_KEY = "wh-client-tab-leader";
const TAB_ID_KEY = "wh-client-tab-id";
const LEADER_STALE_MS = 5_000;
const HEARTBEAT_MS = 1_500;

type LeaderRecord = { id: string; at: number };

function readLeader(): LeaderRecord | null {
  try {
    const raw = localStorage.getItem(LEADER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LeaderRecord;
    if (typeof parsed?.id !== "string" || typeof parsed?.at !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeLeader(id: string): void {
  const rec: LeaderRecord = { id, at: Date.now() };
  localStorage.setItem(LEADER_KEY, JSON.stringify(rec));
}

function tabId(): string {
  try {
    let id = sessionStorage.getItem(TAB_ID_KEY);
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(TAB_ID_KEY, id);
    }
    return id;
  } catch {
    return `tab-${Math.random().toString(36).slice(2)}`;
  }
}

function isLeaderStale(rec: LeaderRecord | null): boolean {
  if (!rec) return true;
  return Date.now() - rec.at > LEADER_STALE_MS;
}

function claimLeaderIfFree(myId: string): boolean {
  const cur = readLeader();
  if (!cur || cur.id === myId || isLeaderStale(cur)) {
    writeLeader(myId);
    return readLeader()?.id === myId;
  }
  return false;
}

export type SingleTabGuard = {
  isLeader: () => boolean;
  dispose: () => void;
};

/** Returns null when this tab is blocked (not the leader). */
export function startSingleTabGuard(opts?: { disabled?: boolean }): SingleTabGuard | null {
  if (opts?.disabled) {
    return { isLeader: () => true, dispose: () => {} };
  }

  const myId = tabId();
  if (!claimLeaderIfFree(myId)) {
    return null;
  }

  const heartbeat = window.setInterval(() => {
    const cur = readLeader();
    if (!cur || cur.id === myId || isLeaderStale(cur)) {
      writeLeader(myId);
    }
  }, HEARTBEAT_MS);

  const onStorage = (ev: StorageEvent) => {
    if (ev.key !== LEADER_KEY) return;
    claimLeaderIfFree(myId);
  };
  window.addEventListener("storage", onStorage);

  const release = () => {
    const cur = readLeader();
    if (cur?.id === myId) {
      try {
        localStorage.removeItem(LEADER_KEY);
      } catch {
        /* ignore */
      }
    }
  };
  window.addEventListener("pagehide", release);
  window.addEventListener("beforeunload", release);

  return {
    isLeader: () => {
      const cur = readLeader();
      return cur?.id === myId && !isLeaderStale(cur);
    },
    dispose: () => {
      window.clearInterval(heartbeat);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pagehide", release);
      window.removeEventListener("beforeunload", release);
      release();
    },
  };
}

export function mountSecondaryTabBlocker(): void {
  const layer = document.createElement("div");
  layer.id = "single-tab-blocker";
  layer.className = "single-tab-blocker";
  layer.setAttribute("role", "alertdialog");
  layer.setAttribute("aria-labelledby", "single-tab-blocker-title");
  layer.innerHTML = `
    <div class="single-tab-blocker-card pixel-text">
      <p id="single-tab-blocker-title" class="single-tab-blocker-title">Witch Hunt is already open</p>
      <p class="single-tab-blocker-body">Use the other tab or window, or close it and <button type="button" class="single-tab-blocker-retry kit-btn kit-btn--compact">try again</button>.</p>
    </div>
  `;
  document.body.appendChild(layer);
  layer.querySelector(".single-tab-blocker-retry")?.addEventListener("click", () => {
    location.reload();
  });
}