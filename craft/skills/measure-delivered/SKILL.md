---
name: measure-delivered
description: Measure the file that ships against the plan's numbers, never trusting that the export ran. Use when a media file — video, audio, image, model — is exported or encoded for delivery.
---

1. Take the plan's numbers: length, frame rate, size, loudness, peaks, codec, color range.
2. Measure each on the delivered file with a tool that reads the file, not its name or the export log.
3. Measure at the seams: the frames at each cut, the first and last frame, the loudest moment.
4. Mark any number you could not measure as not verified.

An exit code of 0 proves the tool ran, never that the file is right.

The file is a preview whose look is not yet approved → use **preview-ladder** skill. The fault has no planned number to measure → use **inspect-off-default** skill.

## Check

Each planned number has a measured value beside it. Each pair matches, or the gap is listed.
