# M-010 · Reference from the Strong recording: motion and structure, written down

- **Status:** done
- **Epic:** E18 Road to 1.0 (2026-10-04)
- **Depends on:** —
- **Spec:** `docs/MOTION.md`, `docs/STRONG-PARITY.md`
- **Estimate:** S

## Goal

Nobody implements "like Strong" from memory. The owner's screen recording of Strong 6.5.0 (3 min 08 s, 60 fps,
every feature walked through) is turned into two written references that the E18 tickets cite. PRSET copies the
**structure, behaviour and timing**, not the visuals: colours, type and shapes stay on the board.

## Acceptance criteria

- [x] `docs/MOTION.md`: session sheet geometry and timing measured frame by frame, the in-session interactions,
      the modal usage, a checklist for M-012 and M-020 → M-024.
- [x] `docs/STRONG-PARITY.md`: tab by tab and setting by setting — what Strong has, what PRSET has, the target, the ticket.
- [x] No Strong asset, screenshot or recording is committed.

## Notes (filled by the implementer)

- Measured by tracking a fixed element of the sheet on every frame (`ffmpeg` raw pixel column, 60 fps): the open is a
  critically damped movement, 99 % at 350 ms, no overshoot → proposed token `sessionSheet: { dampingRatio: 1, duration: 380 }`.
- Geometry: docked bar 64 pt on an 83 pt tab bar; full sheet top 1 pt under the safe area; backdrop black ≈ 0.54.
- Interactions seen only briefly in the recording (set delete swipe, rest timer running, keyboard) are described as
  observed, without frame counts; M-021 and M-023 implement them to the spec in `docs/screens/03-logger.md`.
- // TODO(visual): a human compares the finished session sheet side by side with the recording (M-050).
