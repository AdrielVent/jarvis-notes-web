# VNUA Lock — browser companion

Record a voice log and get organized notes. Speech is transcribed with Whisper running inside your browser; audio is never uploaded, and notes are saved only in your browser's storage. No accounts, API keys, or analytics. This repository is the browser companion, not the native SwiftUI application. Browser storage is device/browser-specific; export important notes before clearing site data or changing browsers. The first model download requires connectivity.

- Live demo: https://adrielvent.github.io/jarvis-notes-web/
- Tip: the first transcription downloads a 40 MB model. Open the page once on Wi-Fi before presenting, or use **Settings → Load demo notes** for synthetic sample notes.

Pages: `index.html` is the app (Notes tab); `how-it-works.html` and `privacy.html` are plain pages with the same header and tabs.
Type is Tinos with Cousine, served from `assets/fonts/`. See the third-party notices for the model and library downloaded at runtime.

Run locally: `python3 -m http.server 8765` in this folder, then open http://localhost:8765.
Tests: `node --test tests/*.mjs`

Release review: confirm recording, transcription, save/search, export and failure recovery in supported desktop and mobile browsers. The native iOS release is a separate project and requires its own signed build, permission review and real-device validation.

Limits: English only; the smallest Whisper model mishears some words. Summaries, key points, and action items are selected from your own sentences by simple rules, not generated, so check them before sharing.

Credits and licenses: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The wallpaper is original artwork; no third-party images are bundled.
