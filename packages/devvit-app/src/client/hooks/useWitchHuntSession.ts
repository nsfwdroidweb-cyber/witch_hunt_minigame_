import { useEffect, useMemo, useState } from "react";
import type { InitResponse } from "../../shared/api.js";
import { createDevvitMatchTransport } from "../transport/match-transport.js";
import { useMatchClient } from "./useMatchClient.js";

/** Devvit session hook — shared MatchTransport + normalized MatchClientView. */
export function useWitchHuntSession() {
  const transport = useMemo(() => createDevvitMatchTransport(), []);
  const [init, setInit] = useState<InitResponse | null>(null);

  useEffect(() => {
    void transport.init().then(setInit).catch(() => setInit(null));
  }, [transport]);

  const client = useMatchClient(transport);

  return {
    loading: client.loading,
    error: client.error,
    init,
    match: client.view.public,
    privateState: client.view.private,
    displayName: client.displayName,
    joined: client.joined,
    join: client.join,
    ready: client.ready,
    setDisplayName: client.setDisplayName,
    seatsFilled: client.seatsFilled,
    sendClientMessage: client.sendClientMessage,
    sendChat: client.sendChat,
    leaveMatch: client.leaveMatch,
    chatLines: client.chatLines,
  };
}