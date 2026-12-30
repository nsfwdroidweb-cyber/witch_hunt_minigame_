import type { PublicEnvelope } from "@witch-hunt/shared";

type WinOverlayProps = {
  publicState: PublicEnvelope;
};

export function WinOverlay({ publicState }: WinOverlayProps) {
  const winner = publicState.winner;
  if (!winner) return null;

  const headline =
    winner.winner === "pilgrim" ? "Pilgrims prevail" : "The Coven triumphs";

  return (
    <div className="devvit-win-overlay pixel-text" role="status">
      <div className="devvit-win-card">
        <p className="devvit-win-kicker">Game over</p>
        <h2 className="devvit-win-title">{headline}</h2>
        <p className="devvit-win-reason muted">{winner.reason}</p>
        <p className="devvit-win-faction muted">
          {winner.winner === "pilgrim" ? "Pilgrim" : "Coven"} victory
        </p>
      </div>
    </div>
  );
}