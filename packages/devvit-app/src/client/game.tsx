import "./witch-hunt.css";

import { CLIENT_VERSION, validateDisplayName } from "@witch-hunt/shared";
import { renderApp } from "./bootstrap-dom.js";
import { useState } from "react";
import { GlobalChatPanel } from "./components/GlobalChatPanel.js";
import { MatchChatPanel } from "./components/MatchChatPanel.js";
import { SeatRing } from "./SeatRing.js";
import { useGlobalChat } from "./hooks/useGlobalChat.js";
import { NightHints } from "./components/NightHints.js";
import { VoteAbilityRail } from "./components/VoteAbilityRail.js";
import { WinOverlay } from "./components/WinOverlay.js";
import { useAbilityArm } from "./hooks/useAbilityArm.js";
import { usePhaseCountdown } from "./hooks/usePhaseCountdown.js";
import { useWitchHuntSession } from "./hooks/useWitchHuntSession.js";
import {
  isAudioMuted,
  playMenuClick,
  setAudioMuted,
} from "./match-audio.js";
import { bannerForPhase } from "./match/phase-utils.js";

function Game() {
  const {
    loading,
    error,
    init,
    match,
    privateState,
    displayName,
    joined,
    setDisplayName,
    join,
    ready,
    sendClientMessage,
    sendChat,
    leaveMatch,
    chatLines,
  } = useWitchHuntSession();

  const [chatDraft, setChatDraft] = useState("");
  const [globalDraft, setGlobalDraft] = useState("");
  const [nameDraft, setNameDraft] = useState("");
  const [muted, setMuted] = useState(isAudioMuted);

  const globalChatEnabled = Boolean(init?.globalChatAvailable);
  const globalChat = useGlobalChat(globalChatEnabled, displayName);
  const canGlobalChat = validateDisplayName(displayName.trim()).ok;

  const seatsMax = init?.seatsMax ?? match?.lobby.required ?? 8;
  const seatsFilled = match?.lobby.fillCount ?? init?.seatsFilled ?? 0;
  const lobbyReady = match?.phase === "lobby";
  const readyCount = match?.lobby.readyCount ?? 0;

  const { abilityArmed, toggleArm, disarm } = useAbilityArm(match, privateState ?? null);
  const countdown = usePhaseCountdown(match);

  const nameDraftDirty = joined && nameDraft !== "" && nameDraft !== displayName;
  const inMatch = joined && match && privateState && match.phase !== "lobby";

  return (
    <div className="shell pixel-text devvit-match-shell">
      <div className="match-float-bar">
        {countdown.visible && match && match.phase !== "lobby" && (
          <span className="countdown" aria-live="polite">
            {countdown.text}
          </span>
        )}
        <button
          type="button"
          className="kit-btn kit-btn--compact devvit-mute-btn"
          aria-pressed={muted}
          title={muted ? "Unmute sounds" : "Mute sounds"}
          onClick={() => {
            const next = !muted;
            setAudioMuted(next);
            setMuted(next);
          }}
        >
          {muted ? "Sound off" : "Sound on"}
        </button>
      </div>

      <div className="plaque">
        <h1 className="title">WITCH HUNT</h1>
        {match && <p className="phase-banner">{bannerForPhase(match)}</p>}
      </div>

      {loading && !init && <p className="muted">Summoning the circle…</p>}
      {error && <p className="muted">{error}</p>}

      {init && (
        <>
          <p className="seats">
            Seats {seatsFilled} / {seatsMax}
            {init.subredditName ? ` · r/${init.subredditName}` : null}
          </p>

          {globalChatEnabled && (
            <GlobalChatPanel
              lines={globalChat.lines}
              draft={globalDraft}
              error={globalChat.error}
              disabled={!canGlobalChat || globalChat.sending}
              onDraftChange={setGlobalDraft}
              onSend={() => {
                const text = globalDraft.trim();
                if (!text) return;
                void globalChat.send(text).then((ok) => {
                  if (ok) setGlobalDraft("");
                });
              }}
            />
          )}

          {joined && lobbyReady && match && privateState && (
            <SeatRing
              seats={match.seats}
              selfName={displayName}
              selfSeatIndex={privateState.seatIndex}
              seatsMax={seatsMax}
              publicState={match}
              privateState={privateState}
              abilityArmed={false}
            />
          )}

          {inMatch && privateState && (
            <>
              <VoteAbilityRail
                publicState={match}
                privateState={privateState}
                seatsMax={seatsMax}
                selfName={displayName}
                abilityArmed={abilityArmed}
                onToggleAbilityArm={toggleArm}
                onDisarmAbility={disarm}
                sendClientMessage={sendClientMessage}
              />
              <NightHints publicState={match} privateState={privateState} />
            </>
          )}

          {joined && (
            <MatchChatPanel
              publicState={match}
              privateState={privateState ?? null}
              chatLines={chatLines}
              chatDraft={chatDraft}
              onChatDraftChange={setChatDraft}
              onSendChat={(text) => void sendChat(text)}
              onLeave={() => void leaveMatch()}
            />
          )}

          {!joined ? (
            <>
              <label className="muted">
                Display name
                <br />
                <input
                  className="display-name"
                  value={displayName}
                  maxLength={20}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </label>
              <button
                type="button"
                className="kit-btn kit-btn--gold"
                disabled={loading}
                onClick={() => {
                  playMenuClick();
                  void join();
                }}
              >
                Take a seat
              </button>
            </>
          ) : (
            <>
              <label className="muted">
                Your name in the circle
                <br />
                <input
                  className="display-name"
                  value={nameDraft || displayName}
                  maxLength={20}
                  disabled={!lobbyReady}
                  title={lobbyReady ? undefined : "Names lock when the match deals"}
                  onChange={(e) => setNameDraft(e.target.value)}
                />
              </label>
              {lobbyReady && nameDraftDirty && (
                <button
                  type="button"
                  className="kit-btn"
                  onClick={() => {
                    playMenuClick();
                    const next = (nameDraft || displayName).trim();
                    void sendClientMessage({ type: "profile_update", displayName: next }).then(
                      (res) => {
                        if (res.ok) setNameDraft("");
                      }
                    );
                  }}
                >
                  Save name
                </button>
              )}
              {lobbyReady && (
                <button
                  type="button"
                  className="kit-btn kit-btn--gold"
                  disabled={loading}
                  onClick={() => {
                    playMenuClick();
                    void ready();
                  }}
                >
                  Ready ({readyCount}/{seatsMax})
                </button>
              )}
            </>
          )}

          {match?.winner && <WinOverlay publicState={match} />}
        </>
      )}

      <p className="intro-version-code" aria-label="Game version">
        v{CLIENT_VERSION}
      </p>
    </div>
  );
}

const shell = document.getElementById("app-mount");
if (shell) {
  renderApp(shell, <Game />);
}