# Scenario Builder — Alpha prototype

Standalone browser prototype: open `index.html` in a browser, ideally through HTTPS or localhost for microphone access.

## Included
- Teacher uploads existing PNG/JPG/WebP comic with printed speech bubbles.
- Drag to map existing speech bubble rectangles; reorder and label dialogue.
- Attach WAV, MP3, M4A, OGG or WebM audio to each bubble.
- Student recording view with microphone capture (permission and secure context required) or audio upload.
- Shared-screen presentation with full-page and focused-bubble modes, automatic sequence playback, and discussion prompts.
- Local IndexedDB save and JSON export/import (including embedded image and audio).

## Limitations
- **Not deployed or integrated into production SI Mothership.** This lives only on the `scenario-builder` GitHub branch.
- Student and teacher views run in the **same browser/device** for now. There is no multi-device student assignment, account syncing, or server-side storage.
- Focus mode zooms to the bubble, not a separately cropped panel.
- File size caps: image 15 MB, audio 20 MB each, import 80 MB.
- Browser microphone recordings typically use WebM or another supported codec rather than WAV; uploaded WAV is supported.
- Comic bubble regions are manually drawn; no OCR or automatic detection.

## Next steps
Connect to a dedicated server-side storage and student assignment flow, then integrate with Mothership's activity lobby and shared-screen presentation routing without altering production until tested.
