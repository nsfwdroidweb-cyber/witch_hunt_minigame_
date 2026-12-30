import { useCallback, useEffect, useMemo, useState } from "react";
import type { PrivateEnvelope, PublicEnvelope } from "@witch-hunt/shared";
import { isCovenKillVotingActive } from "../match/vote-interaction.js";

export function useAbilityArm(
  publicState: PublicEnvelope | null,
  privateState: PrivateEnvelope | null
) {
  const [armed, setArmed] = useState(false);

  const contextKey = useMemo(() => {
    if (!privateState?.voteAbility) return "";
    const nightKey =
      publicState?.phase === "night"
        ? `r${publicState.round}:${publicState.night?.stepEndsAtMs ?? ""}`
        : (privateState.night?.stepId ?? "");
    return `${publicState?.phase ?? ""}:${publicState?.day?.subphase ?? ""}:${nightKey}:${privateState.voteAbility.ability.submitted}`;
  }, [publicState, privateState]);

  useEffect(() => {
    setArmed(isCovenKillVotingActive(publicState, privateState));
  }, [contextKey, publicState, privateState]);

  const toggleArm = useCallback(() => {
    setArmed((prev) => !prev);
  }, []);

  const disarm = useCallback(() => setArmed(false), []);

  return { abilityArmed: armed, toggleArm, disarm, setArmed };
}