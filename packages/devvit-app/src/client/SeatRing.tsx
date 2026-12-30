import type { PrivateEnvelope, PublicEnvelope, PublicSeat } from "@witch-hunt/shared";
import { seatTileVariant } from "./match/vote-interaction.js";

type SeatRingProps = {
  seats: PublicSeat[];
  selfName: string | null;
  selfSeatIndex: number | null;
  seatsMax: number;
  publicState: PublicEnvelope;
  privateState: PrivateEnvelope;
  abilityArmed: boolean;
  onSelectSeat?: (seatIndex: number) => void;
};

export function SeatRing({
  seats,
  selfName,
  selfSeatIndex,
  seatsMax,
  publicState,
  privateState,
  abilityArmed,
  onSelectSeat,
}: SeatRingProps) {
  const byIndex = new Map(seats.map((s) => [s.seatIndex, s]));
  const tiles: PublicSeat[] = [];
  for (let i = 0; i < seatsMax; i++) {
    tiles.push(
      byIndex.get(i) ?? {
        seatIndex: i,
        playerId: null,
        displayName: null,
        teenId: null,
        alive: false,
        castOutBeyondThreshold: false,
        revealedRoleId: null,
        ready: false,
      }
    );
  }

  return (
    <section className="devvit-seat-ring" aria-label="Circle seats">
      <div className="vote-seat-grid">
        {tiles.map((seat) => {
          const filled = Boolean(seat.displayName);
          const isSelf =
            selfSeatIndex !== null
              ? seat.seatIndex === selfSeatIndex
              : Boolean(filled && selfName && seat.displayName === selfName);

          const { variant, clickable } = seatTileVariant(
            publicState,
            privateState,
            seat.seatIndex,
            abilityArmed
          );

          const classes = ["vote-tile", "pixel-text", `vote-tile--${variant}`];
          if (!filled && variant === "greyed") classes.push("vote-tile--empty");
          if (isSelf && variant === "self") classes.push("vote-tile--self");

          const label = filled ? seat.displayName!.slice(0, 3).toUpperCase() : "—";
          const canClick = clickable && Boolean(onSelectSeat);

          return (
            <button
              key={seat.seatIndex}
              type="button"
              className={classes.join(" ")}
              disabled={!canClick}
              title={filled ? seat.displayName! : "Empty seat"}
              onClick={() => canClick && onSelectSeat!(seat.seatIndex)}
            >
              <span className="devvit-seat-initial">{label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}