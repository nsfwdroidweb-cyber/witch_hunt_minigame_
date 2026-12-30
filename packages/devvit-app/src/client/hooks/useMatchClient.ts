import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  emptyMatchClientView,
  type ChatLineMessage,
  type ClientMessage,
  type MatchActionResult,
  type MatchClientView,
  type MatchTransport,
  type ServerMessage,
} from "@witch-hunt/shared";
import { devvitChatVisibleInView } from "../devvit-chat-filter.js";
import type { createDevvitMatchTransport } from "../transport/match-transport.js";

type DevvitTransport = ReturnType<typeof createDevvitMatchTransport>;

type MatchClientState = {
  loading: boolean;
  error: string | null;
  joined: boolean;
  displayName: string;
  channelId: string | null;
  view: MatchClientView;
  chatLines: ChatLineMessage[];
};

function mergeChatLine(prev: ChatLineMessage[], line: ChatLineMessage): ChatLineMessage[] {
  if (prev.some((p) => p.atMs === line.atMs && p.text === line.text && p.senderName === line.senderName)) {
    return prev;
  }
  const next = [...prev, line];
  if (next.length > 80) return next.slice(-80);
  return next;
}

export function useMatchClient(transport: MatchTransport) {
  const devvitTransport = transport as DevvitTransport;
  const viewRef = useRef<MatchClientView>(emptyMatchClientView());
  const [state, setState] = useState<MatchClientState>({
    loading: true,
    error: null,
    joined: false,
    displayName: "",
    channelId: null,
    view: emptyMatchClientView(),
    chatLines: [],
  });

  viewRef.current = state.view;

  useEffect(() => {
    transport.setListeners?.({
      onServerMessage: (msg: ServerMessage) => {
        if (msg.type !== "chat_line") return;
        if (!devvitChatVisibleInView(msg, viewRef.current)) return;
        setState((s) => ({
          ...s,
          chatLines: mergeChatLine(s.chatLines, msg),
        }));
      },
    });
  }, [transport]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const session = await transport.initSession?.();
        if (cancelled) return;
        const publicSnap = (await transport.fetchPublicState?.()) ?? null;
        if (cancelled) return;
        setState((s) => ({
          ...s,
          loading: false,
          displayName: session?.displayName ?? s.displayName,
          channelId: session?.postId ?? session?.matchId ?? null,
          view: {
            public: publicSnap,
            private: s.view.private,
          },
        }));
      } catch (e) {
        if (cancelled) return;
        setState((s) => ({
          ...s,
          loading: false,
          error: e instanceof Error ? e.message : "Init failed",
        }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [transport]);

  useEffect(() => {
    if (!state.channelId) return;
    return transport.subscribePublicState(state.channelId, (publicState) => {
      setState((s) => ({
        ...s,
        view: { ...s.view, public: publicState },
      }));
      void transport.fetchPrivateState?.().then((privateState) => {
        if (!privateState) return;
        setState((s) => ({
          ...s,
          view: { ...s.view, private: privateState },
        }));
      });
    });
  }, [state.channelId, transport]);

  const refreshChat = useCallback(async () => {
    const lines = await devvitTransport.fetchChatHistory?.();
    if (!lines?.length) return;
    const view = viewRef.current;
    const filtered = lines.filter((line) => devvitChatVisibleInView(line, view));
    setState((s) => ({ ...s, chatLines: filtered }));
  }, [devvitTransport]);

  useEffect(() => {
    if (!state.joined) return;
    void refreshChat();
  }, [
    state.joined,
    state.view.public?.phase,
    state.view.public?.matchId,
    refreshChat,
  ]);

  const join = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      await transport.joinLobby(state.displayName);
      const [publicSnap, privateSnap] = await Promise.all([
        transport.fetchPublicState?.() ?? null,
        transport.fetchPrivateState?.() ?? null,
      ]);
      setState((s) => ({
        ...s,
        loading: false,
        joined: true,
        view: {
          public: publicSnap,
          private: privateSnap ?? s.view.private,
        },
      }));
      await refreshChat();
    } catch (e) {
      setState((s) => ({
        ...s,
        loading: false,
        error: e instanceof Error ? e.message : "Join failed",
      }));
    }
  }, [state.displayName, transport, refreshChat]);

  const ready = useCallback(async () => {
    const res = await transport.sendReady();
    if (!res.ok && res.reason !== "not_supported") {
      setState((s) => ({
        ...s,
        error:
          res.reason === "disconnected" ? "Could not signal ready" : s.error,
      }));
    } else if (res.ok) {
      const publicSnap = (await transport.fetchPublicState?.()) ?? null;
      setState((s) => ({
        ...s,
        view: { ...s.view, public: publicSnap ?? s.view.public },
      }));
    }
    return res;
  }, [transport]);

  const leaveMatch = useCallback(async () => {
    const res = await transport.sendClientMessage({ type: "leave_match" });
    if (res.ok) {
      setState((s) => ({
        ...s,
        joined: false,
        chatLines: [],
        view: emptyMatchClientView(),
      }));
    }
    return res;
  }, [transport]);

  useEffect(() => {
    if (!state.joined) return;
    const onPageHide = () => {
      void fetch("/api/match/leave", { method: "POST", keepalive: true });
    };
    window.addEventListener("pagehide", onPageHide);
    return () => window.removeEventListener("pagehide", onPageHide);
  }, [state.joined]);

  useEffect(() => {
    if (!state.joined) return;
    const heartbeat = () => {
      void fetch("/api/match/presence", { method: "POST" });
    };
    heartbeat();
    const id = window.setInterval(heartbeat, 30_000);
    return () => window.clearInterval(id);
  }, [state.joined]);

  const setDisplayName = useCallback((displayName: string) => {
    setState((s) => ({ ...s, displayName }));
  }, []);

  const sendClientMessage = useCallback(
    async (msg: ClientMessage): Promise<MatchActionResult> => {
      const res = await transport.sendClientMessage(msg);
      if (!res.ok) {
        if (res.reason === "rejected") {
          setState((s) => ({
            ...s,
            error: res.message ?? res.code ?? "Action rejected",
          }));
        }
        return res;
      }
      if (msg.type === "leave_match") {
        setState((s) => ({
          ...s,
          joined: false,
          chatLines: [],
          view: emptyMatchClientView(),
        }));
        return res;
      }
      if (msg.type === "chat" && res.ok) {
        await refreshChat();
        return res;
      }
      if (msg.type === "profile_update" && res.ok) {
        setState((s) => ({ ...s, displayName: msg.displayName, error: null }));
        const publicSnap = (await transport.fetchPublicState?.()) ?? null;
        setState((s) => ({
          ...s,
          view: { ...s.view, public: publicSnap ?? s.view.public },
        }));
        return res;
      }
      const [publicSnap, privateSnap] = await Promise.all([
        transport.fetchPublicState?.() ?? null,
        transport.fetchPrivateState?.() ?? null,
      ]);
      setState((s) => ({
        ...s,
        error: null,
        view: {
          public: publicSnap ?? s.view.public,
          private: privateSnap ?? s.view.private,
        },
      }));
      return res;
    },
    [transport, refreshChat]
  );

  const sendChat = useCallback(
    (text: string) => sendClientMessage({ type: "chat", text }),
    [sendClientMessage]
  );

  const seatsFilled = useMemo(() => {
    const pub = state.view.public;
    if (pub) return pub.lobby.fillCount;
    return undefined;
  }, [state.view.public]);

  return {
    ...state,
    seatsFilled,
    join,
    ready,
    leaveMatch,
    setDisplayName,
    sendClientMessage,
    sendChat,
  };
}