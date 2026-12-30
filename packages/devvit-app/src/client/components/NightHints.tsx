import type { PrivateEnvelope, PublicEnvelope } from "@witch-hunt/shared";
import { seatLabel } from "../match/vote-interaction.js";

type NightHintsProps = {
  publicState: PublicEnvelope;
  privateState: PrivateEnvelope;
};

export function NightHints({ publicState, privateState }: NightHintsProps) {
  if (publicState.phase !== "night" || !privateState.alive) return null;

  const chunks: string[] = [];
  const { roleId, night } = privateState;

  if (roleId === "false_witness") {
    chunks.push("False Witness — listen on coven chat; you cannot join the kill vote.");
  }

  if (night.covenAllySeatIndices.length && night.legalTargets.length === 0) {
    const names = night.covenAllySeatIndices
      .map((i) => seatLabel(publicState, i))
      .join(", ");
    chunks.push(`Coven allies: ${names}`);
  }

  if (night.ministerNote) chunks.push(night.ministerNote);
  if (night.seerResult) {
    const t = night.seerResult;
    chunks.push(`Vision (${seatLabel(publicState, t.targetSeatIndex)}): ${t.hint}`);
  }
  if (privateState.confessor?.hintResult) {
    const c = privateState.confessor.hintResult;
    chunks.push(`Confessor hint (${seatLabel(publicState, c.targetSeatIndex)}): ${c.hint}`);
  }

  if (!chunks.length) return null;

  return (
    <div className="devvit-night-hints">
      {chunks.map((text, i) => (
        <p key={`${i}-${text.slice(0, 16)}`} className="muted pixel-text">
          {text}
        </p>
      ))}
    </div>
  );
}