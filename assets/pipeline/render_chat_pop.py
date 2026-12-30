#!/usr/bin/env python3
"""Synthesize chat-pop.wav — soft Messenger-style message pop (not notification ping)."""

from __future__ import annotations

import math
import struct
import wave
from pathlib import Path

_REPO = Path(__file__).parents[2]
OUT = _REPO / "packages" / "client" / "public" / "audio" / "chat-pop.wav"


def _chirp_pop(
    buf: list[float],
    sr: int,
    *,
    start_s: float,
    dur_s: float,
    freq0: float,
    freq1: float,
    amp: float,
    decay: float,
) -> None:
    """Exponential pitch drop with quick attack (bubble / message pop)."""
    i0 = int(start_s * sr)
    n = int(dur_s * sr)
    phase = 0.0
    for i in range(n):
        idx = i0 + i
        if idx >= len(buf):
            break
        t = i / sr
        frac = t / dur_s if dur_s else 1.0
        freq = freq0 * ((freq1 / freq0) ** frac)
        phase += 2 * math.pi * freq / sr
        attack = 1.0 - math.exp(-220 * t)
        env = attack * math.exp(-decay * t)
        body = math.sin(phase) + 0.22 * math.sin(phase * 2.0)
        buf[idx] += body * amp * env


def main() -> None:
    sr = 44100
    duration = 0.28
    n = int(sr * duration)
    buf = [0.0] * n

    # Two soft pops — closer to in-thread Messenger "message sent" than alert ping.
    _chirp_pop(buf, sr, start_s=0.0, dur_s=0.055, freq0=920.0, freq1=520.0, amp=0.38, decay=38.0)
    _chirp_pop(buf, sr, start_s=0.042, dur_s=0.1, freq0=640.0, freq1=310.0, amp=0.32, decay=24.0)

    peak = max(abs(x) for x in buf) or 1.0
    scaled = [x / peak * 0.8 for x in buf]

    OUT.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(OUT), "w") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        frames = b"".join(
            struct.pack("<h", int(max(-32767, min(32767, x * 32767)))) for x in scaled
        )
        w.writeframes(frames)
    print(f"wrote {OUT} ({len(scaled)} samples)")


if __name__ == "__main__":
    main()