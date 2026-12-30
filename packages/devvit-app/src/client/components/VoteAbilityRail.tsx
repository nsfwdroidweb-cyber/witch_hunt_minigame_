import type { ClientMessage, PrivateEnvelope, PublicEnvelope } from "@witch-hunt/shared";
import { SeatRing } from "../SeatRing.js";
import { playMenuClick } from "../match-audio.js";
import {
  dispatchAbilityPassMessage,
  dispatchAbilityTargetMessage,
  voteRailTitle,
  voteStatusText,
} from "../match/vote-interaction.js";

type VoteAbilityRailProps = {
  publicState: PublicEnvelope;
  privateState: PrivateEnvelope;
  seatsMax: number;
  selfName: string | null;
  abilityArmed: boolean;
  onToggleAbilityArm: () => void;
  onDisarmAbility: () => void;
  sendClientMessage: (msg: ClientMessage) => Promise<unknown>;
};

export function VoteAbilityRail({
  publicState,
  privateState,
  seatsMax,
  selfName,
  abilityArmed,
  onToggleAbilityArm,
  onDisarmAbility,
  sendClientMessage,
}: VoteAbilityRailProps) {
  const panel = privateState.voteAbility;

  if (
    publicState.phase === "day" &&
    publicState.day.subphase === "hag_cast" &&
    privateState.roleId !== "village_hag"
  ) {
    return (
      <p className="vote-status muted pixel-text">
        The vote has ended. Only the Village Hag acts — night follows after cast-out.
      </p>
    );
  }

  if (!panel.panelVisible || !privateState.alive) return null;

  const { ability } = panel;
  const spent = ability.exhausted || ability.submitted;
  const needsArm = ability.available && !spent && !abilityArmed;

  const voteTotal = publicState.lobby.required;
  let progressCount = "—";
  let progressTotal = "—";
  if (publicState.phase === "day" && publicState.day.subphase === "vote") {
    progressCount = String(publicState.day.votesSubmitted ?? 0);
    progressTotal = String(voteTotal);
  } else if (
    publicState.phase === "night" &&
    privateState.faction === "coven" &&
    publicState.night?.covenKillActive
  ) {
    progressCount = String(publicState.night.covenVotesSubmitted);
    progressTotal = String(publicState.night.covenVotesEligible);
  }

  const tally = publicState.day?.lastVoteTally;
  const showTally =
    publicState.phase === "day" &&
    publicState.day.subphase === "vote" &&
    tally &&
    Object.keys(tally).length > 0;

  const handleSeat = (seatIndex: number) => {
    playMenuClick();
    const { circleVote } = panel;
    if (circleVote.active && !circleVote.locked && circleVote.legalTargets.includes(seatIndex)) {
      void sendClientMessage({ type: "day_vote", targetSeatIndex: seatIndex });
      return;
    }
    const abilityMsg = dispatchAbilityTargetMessage(privateState, seatIndex);
    if (abilityMsg) {
      onDisarmAbility();
      void sendClientMessage(abilityMsg);
    }
  };

  const handleAbilityClick = () => {
    playMenuClick();
    if (abilityArmed) {
      onDisarmAbility();
    } else {
      onToggleAbilityArm();
      void sendClientMessage({ type: "ability_arm" });
    }
  };

  const handlePass = () => {
    playMenuClick();
    const msg = dispatchAbilityPassMessage(privateState);
    if (msg) {
      onDisarmAbility();
      void sendClientMessage(msg);
    }
  };

  const status = voteStatusText(publicState, privateState, abilityArmed);

  return (
    <section className="vote-rail devvit-vote-rail pixel-text" aria-label="Vote and abilities">
      <h3 className="vote-burn-title">{voteRailTitle(publicState)}</h3>

      {ability.showButton && (
        <div className="vote-ability-row">
          <button
            type="button"
            className={[
              "ability-btn kit-btn",
              ability.exhausted && !ability.submitted ? "ability-btn--no-power" : "",
              needsArm ? "ability-btn--ready" : "",
              abilityArmed && ability.available ? "ability-btn--armed" : "",
              spent ? "ability-btn--spent" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            disabled={spent || (!ability.available && !abilityArmed)}
            title={ability.description}
            aria-pressed={abilityArmed && ability.available}
            onClick={handleAbilityClick}
          >
            {ability.label}
          </button>
          {ability.canPass && ability.available && abilityArmed && (
            <button
              type="button"
              className="ability-pass-btn kit-btn"
              onClick={handlePass}
            >
              {ability.passLabel ?? "Pass"}
            </button>
          )}
        </div>
      )}

      <div className="vote-burn-layout">
        <SeatRing
          seats={publicState.seats}
          seatsMax={seatsMax}
          selfName={selfName}
          selfSeatIndex={privateState.seatIndex}
          publicState={publicState}
          privateState={privateState}
          abilityArmed={abilityArmed}
          onSelectSeat={handleSeat}
        />
        <p className="vote-progress" aria-label={`${progressCount} of ${progressTotal} voted`}>
          <span className="vote-progress-count">{progressCount}</span>
          <span className="vote-progress-meta">of {progressTotal}</span>
        </p>
      </div>

      {status ? <p className="vote-status muted">{status}</p> : null}

      {showTally && (
        <div className="vote-tally muted">
          <h4 className="vote-tally-heading">Last tally</h4>
          <ul>
            {Object.entries(tally).map(([seatStr, count]) => (
              <li key={seatStr}>
                Seat {seatStr}: {count} vote{count === 1 ? "" : "s"}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}