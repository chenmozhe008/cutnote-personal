<div align="center">
  <img src="./logo.svg" width="64" height="64" alt="CutNote" />
  <h1>CutNote</h1>
  <p><strong>Video review for the AI era, built with CutNote.</strong></p>
  <p><a href="README.md"><strong>简体中文</strong></a> &nbsp;|&nbsp; <strong>English</strong></p>
  <p>
    <a href="https://cutnote-studio.pages.dev/app/?lang=en"><img src="https://img.shields.io/badge/Launch_App-Free_%26_No_Sign--in-ff9138?style=for-the-badge" alt="Open CutNote Workbench" /></a>
    <a href="https://cutnote-studio.pages.dev/?lang=en"><img src="https://img.shields.io/badge/Website-Interactive_Demo-1f2937?style=for-the-badge" alt="Visit Website" /></a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/Open_Core-MPL--2.0-2ea44f?style=flat-square" alt="MPL-2.0" />
    <img src="https://img.shields.io/badge/Local--First-Zero_Uploads-0969da?style=flat-square" alt="Zero Uploads" />
    <img src="https://img.shields.io/badge/AI_Agent-MCP_Ready-7c3aed?style=flat-square" alt="MCP Ready" />
    <img src="https://img.shields.io/badge/i18n-Auto_EN_%2F_ZH-57606a?style=flat-square" alt="Bilingual" />
  </p>
  <p>
    <a href="https://cutnote-studio.pages.dev/app/?lang=en">Open Workbench</a> ·
    <a href="https://cutnote-studio.pages.dev/?lang=en">Visit Website</a> ·
    <a href="https://cutnote-studio.pages.dev/app/CutNote-Agent.zip">Download Agent Helper</a> ·
    <a href="https://github.com/chenmozhe008/cutnote-personal/issues/new?title=CutNote%20Feedback">Feedback (GitHub Issues)</a>
  </p>
</div>

---

Which second, which spot, and what to change? Circle it right on the frame and write your note. CutNote bundles exact timestamps, annotated screenshots, and revision requests together—so both AI agents and human editors know precisely what you mean.

- 🎯 **Frame-Accurate Annotations**: Mark any single frame, clip range, or full film with numbered boxes, arrows, freehand pen, and text labels.
- 🤖 **Direct AI Agent Handoff**: Works with Codex, Antigravity, Claude Code, and WorkBuddy—annotate, say *"Review done"*, and let your Agent read the exact timestamps and screenshots.
- 🎬 **Local-First & NLE Ready**: Free in your browser with zero uploads; export markers straight to CapCut/Jianying Pro, DaVinci Resolve (EDL/OTIO), or Final Cut Pro (FCPXML), or sign in inside the app for team & client review.

![Annotated frame of Returning Sails at 00:05.20 with numbered boxes and arrows marking birds and the sail](./shots/review-notes.jpg)

[View full image](https://cutnote-studio.pages.dev/shots/review-notes.jpg) · [Compare original vs. revision on the website](https://cutnote-studio.pages.dev/?lang=en#top)

## Frame Annotations & Time Scopes

Combine numbered boxes, arrows, freehand pen strokes, and text labels on any frame. Every note can target a single frame, a clip range, or the entire film.

| Scope | Example note from *Returning Sails* | How to mark |
| --- | --- | --- |
| Frame | `00:01.52` — Remove the bright flicker on the mountain ridge. | Pause on the frame, click **Annotate**, and box the spot. |
| Clip | `00:03.32 – 00:06.64` — Lower close-up score by 8 dB. | Set In & Out points (`I` / `O`), write your note, and preview the clip. |
| Full film | Using the circled water as reference, shift the cyan lake across the film to indigo blue. | Select **Full Film** and mark the reference region. |

To review your own video, simply drag an H.264 MP4 into the library, write your note, and click **Add Note**.

## Hand Off Notes to Your AI Agent

For [first-time setup](https://cutnote-studio.pages.dev/?lang=en#guide), copy the setup prompt from the website and paste it into a local Agent with file access and Node.js 20+ (such as Codex, Antigravity, Claude Code, or WorkBuddy). The prompt tells your Agent to reuse any existing helper or download it automatically. If your Agent cannot download directly, grab [CutNote-Agent.zip](https://cutnote-studio.pages.dev/app/CutNote-Agent.zip) manually and follow [AGENT-GUIDE.en.md](AGENT-GUIDE.en.md).

1. **Say "Start review"** — Once a cut is ready, say this in the same chat. Your Agent opens CutNote; annotate directly on the video and wait for **Synced**.
2. **Say "Review done"** — Your Agent reads all pending notes and annotated screenshots, prepares a revision checklist, and edits within your authorization. When a new cut arrives, click to preview and verify.

**Resume from Recent Reviews** — Open a review with the updated helper. In the same browser on that computer, choose **Connect Agent → Show local Agent reviews → Combine**. Allow local network access if prompted to refresh Agent summaries automatically. Your original videos and note text stay on the device. Open older Agent projects once to register them. The [local library](http://localhost:4779/app/) is available while the helper is running.

You can also revise manually or use **Share & Export** to download an annotated bundle, Word/HTML report, or NLE markers (SRT, EDL, OTIO, FCPXML) for CapCut/Jianying Pro, DaVinci Resolve, and Final Cut Pro.

## Version History & Side-by-Side Comparison

Play the revised cut directly, or click **Add Revision** inside the same project and use **Compare** (wipe or side-by-side) to verify every note against earlier frames.

## Installation & Data Management

- **Web App (PWA)** — Works best in desktop Chrome or Edge. Install it to your Dock or desktop for a standalone window that shares your local library. Updates are checked automatically online.
- **Offline Package** — [Download CutNote-Offline.zip](https://cutnote-studio.pages.dev/downloads/CutNote-Offline.zip), extract completely, and open `personal/index.html`. Offline storage is separate from the web app.
- **Backup & Restore** — Notes, screenshots, and drafts are stored locally in your browser. Before switching machines or clearing browser data, export a `.cutnote` backup from **Project Backup & Notes** and keep copies of your source videos. Drop the backup onto the library to restore as a separate copy.
- **Privacy** — Personal mode never uploads your footage. Only share exported bundles, backups, or handoff folders with people and tools you trust.

<details>
<summary>Advanced · Folder Handoff from an Open Web Project</summary>

### Already annotated in the browser?

Use folder handoff to keep every round organized in a dedicated local directory:

1. Open **Share & Export → Send to AI → Agent Handoff** and choose an empty, non-synced local folder dedicated to this project.
2. Click **Copy Agent Prompt** and send the prompt along with the folder path to your local Agent.
3. Keep the review tab open. Once the Agent reads the round, status updates to **Agent read**; when it submits a revised video, click to preview, add as a new version, and verify note by note.

### Optional Local CLI (`agent.mjs`)

Agents with Node.js 20+ can use `agent.mjs` at the repository root to verify round IDs and versions:

```sh
node agent.mjs wait "<project-folder>" 300
node agent.mjs read "<project-folder>" "<round-id>"
# Save a new revised MP4 without overwriting the original, then submit:
node agent.mjs submit "<project-folder>" "<round-id>" "revision.mp4" "Changed the stern sail to beige"
```

</details>

## Repository Structure

| Path | Description |
| --- | --- |
| `index.html`, `site-i18n.js`, `site.js`, `demo.js`, `site.css` | Bilingual marketing homepage and interactive demo |
| [app/](app/) | Unified Open-Core CutNote web workbench (auto language detection + `EN / 中文` switch) |
| [personal/](personal/) | Legacy standalone personal workbench & offline bundle files |
| [shots/](shots/) & root demo media | Demo screenshots, sample video (*Returning Sails*), and revision clips |
| [AGENT-GUIDE.en.md](AGENT-GUIDE.en.md), `start.mjs`, `agent.mjs` | Local review session launcher & Agent handoff scripts |
| [downloads/](downloads/) & `pack-agent.py` | Helper packages, offline bundle, and NLE marker samples |

## Local Development & Tests

Requires Python 3 and Node.js 20+. No build step required for the static site.

```sh
node --test test-agent.mjs test-start.mjs
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000/` (or append `?lang=en` / `?lang=zh` to test either language).

## Feedback & License

[Report a bug or suggest a feature](https://github.com/chenmozhe008/cutnote-personal/issues/new?title=CutNote%20Feedback) · [Learn about Enterprise](https://cutnote-studio.pages.dev/?lang=en#team)

Personal is built for solo review and AI Agent handoff. Enterprise adds online client review links, shared team libraries, and approval workflows. Please never post private contact details, client data, or unreleased footage in public GitHub Issues.

Licensed under [MPL 2.0](LICENSE). Sample clip *Returning Sails* is included for demonstration.

Author: [@沉默者之二](https://github.com/chenmozhe008)
