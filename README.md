# NoteSynth

[![Live site](https://img.shields.io/badge/live-site-6366f1)](https://clever-liger-2e7c60.netlify.app/)
[![Docker pulls](https://img.shields.io/docker/pulls/vikas9dev/notesynth)](https://hub.docker.com/r/vikas9dev/notesynth)
[![Release](https://img.shields.io/github/v/release/vikas9dev/NoteSynth)](https://github.com/vikas9dev/NoteSynth/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](https://github.com/vikas9dev/NoteSynth/blob/main/LICENSE)

Download captions from **Udemy courses** and **YouTube videos and playlists** as clean, organized Markdown files. No API key needed.

**Quick start:** `docker run -p 3000:3000 vikas9dev/notesynth`, then open http://localhost:3000. Or try the [live site](https://clever-liger-2e7c60.netlify.app/).

NoteSynth has two modes:

1. **📝 Captions** *(default)* — raw lecture captions as Markdown. Fast, free, nothing to configure.
2. **🤖 AI Notes** *(optional)* — captions rewritten into structured study notes by **Claude** (your Claude Code CLI, detected automatically, or an API key), **Groq** or **Gemini**. Keys are entered in Settings — no config file.

---

## 🌐 Live Site

**[https://clever-liger-2e7c60.netlify.app/](https://clever-liger-2e7c60.netlify.app/)**

> ⚠️ **Important Notes:**
>
> - This Netlify deployment runs on a free tier with limited resources (4 GB RAM). As a result, downloading **multiple lectures at once** may cause the app to freeze.
> - AI notes on the live site use **free-tier AI models**, so API quotas may be exhausted at any time. Caption downloads don't use AI.
> - ✅ **Limited usage:** You can download **one lecture at a time** via the live site.
> - 🚀 **For best experience:** Use **Docker** or run locally to download **multiple lectures** without limitations.

---

## 📥 Setup

You need a **Udemy account** enrolled in the courses you want to download. Nothing else is required to get captions.

### Option 1: Docker (Recommended)

**Docker Hub:** [vikas9dev/notesynth](https://hub.docker.com/r/vikas9dev/notesynth)

```bash
docker run -p 3000:3000 vikas9dev/notesynth
```

### Option 2: Run Locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Running locally also enables **automatic Udemy cookie detection** and the **Claude Code CLI** for AI notes.

`npm run dev` and `npm start` listen on `127.0.0.1` only, so other devices on your network can't reach the server. Those two features act with your own browser login and Claude account. To open NoteSynth to your network (`npm run dev -- -H 0.0.0.0`), also set `LOCAL_FEATURES=false` to turn them off; never expose them beyond your machine. The Docker image sets `LOCAL_FEATURES=false` for you.

---

## 📝 Mode 1: Captions (Default)

### How to Download Captions

1. **Get your Udemy cookie**
   - **Automatic (local runs only):** when NoteSynth runs on the same machine as your browser (`npm run dev` / `npm start`, Node 22.5+), it checks Chrome, Chromium, Brave, Edge and Firefox for a logged-in Udemy session and pre-fills the cookie for you. Works on Linux and macOS; on Windows only Firefox is supported. Docker and remote deployments skip it. It only answers requests made to `localhost`.
   - **Manual:**
     - Log in to [Udemy.com](https://www.udemy.com)
     - Open Developer Tools (F12) > Network tab
     - Click on any course to trigger a request
     - Copy the value of the `cookie` header
2. **Load your courses** — click **"Save & Load Courses"**.
3. **Pick lectures** — select a course, then the chapters or lectures you want.
4. **Download** — click **"Download Captions"**. A ZIP of Markdown caption files downloads automatically when done.

### Why Captions?

- **Faster Downloads**: No AI calls, so downloads are nearly instant
- **No API Key or Credits**: Nothing to set up, no rate limits to hit
- **Use Your Preferred AI**: Process the raw captions with AI-powered tools like:
  - **[Claude Code](https://code.claude.com)**, **[Cursor](https://cursor.sh/)** or **[Antigravity](https://www.antigravity.ai/)**
  - **Claude**, **ChatGPT**, or any other AI assistant

> 💡 **Pro Tip**: Download captions in bulk, then use your favourite AI tool to generate notes with your own prompts!

---

## 🤖 Mode 2: AI Notes (Optional)

Prefer NoteSynth to write the notes for you? Each lecture's captions are rewritten into structured Markdown notes, with **Tips**, **Warnings**, and **Examples** highlighted.

### Turning It On

1. Go to **Settings** → **Download Content**
2. Select **"AI Transformed Notes"** — the **AI Provider** panel appears, with **Claude** selected by default
3. Set up a provider (see below). If NoteSynth finds the Claude Code CLI, there's nothing to do
4. Click **Save Settings**, and optionally adjust the prompt and output format in the other tabs
5. Pick lectures and click **"Generate Notes"**

<p align="center">
  <img src="https://raw.githubusercontent.com/vikas9dev/NoteSynth/main/public/img/settings-ai-provider-claude.png" alt="Settings page with AI Transformed Notes selected and the AI Provider panel showing 'Claude Code CLI detected — no API key needed'" width="600">
</p>

### Providers

| Provider | Setup | Notes |
|----------|-------|-------|
| **Claude Code CLI** *(default)* | Install [Claude Code](https://code.claude.com) and log in on the machine running NoteSynth | Detected automatically — **no API key asked for**. Uses your Claude Code account. Local runs only. |
| **Claude API** | Paste a key from the [Claude Console](https://platform.claude.com/settings/keys) in Settings | Shown automatically when the CLI isn't available. Works in Docker and on servers. Uses `claude-opus-5-5`. |
| **Groq** | Choose **Groq / Gemini** in Settings and paste a key from the [Groq Console](https://console.groq.com/keys) | Free tier available |
| **Gemini** | Choose **Groq / Gemini** in Settings and paste a key from [Google AI Studio](https://aistudio.google.com/apikey) | Free tier available |

### How It Works

- **Order:** Claude Code CLI → Claude API key → Groq → Gemini. Providers you haven't set up are skipped; choosing **Groq / Gemini** in Settings puts those first.
- **Never lose captions:** if every provider fails, you still get the lecture's raw captions, and the progress table shows why (for example, "Claude API key is invalid").
- **Claude Code CLI safety:** it runs headless (`claude -p`) with **no tools and no MCP servers**, in an empty temporary folder, so lecture text can only produce text. Because it uses your Claude Code login, it is **only used for requests made from the same machine via `localhost`**.
- **Claude API:** server-side refusal fallback is enabled, so if the model declines a request the API retries it on a suitable fallback model.
- **Keys entered in Settings** are saved in your browser's local storage, not in a file. They are sent to your NoteSynth server only when generating notes, take precedence over server environment variables, and are never logged. Use **Clear** next to a key to remove it.
- **Running locally, nothing is shared:** the NoteSynth server is your own computer. Only the necessary requests leave it — your cookie to Udemy to fetch captions and, in AI Notes mode, the transcript to the AI provider you chose.

### Groq / Gemini Rate Limiting

NoteSynth is built to handle the aggressive rate limits of free-tier Groq and Gemini:

- ⏳ **Intelligent Throttling**: Requests are spaced out (4 seconds for Groq, 1 second for Gemini) to stay within free-tier limits.
- 🔄 **Auto-Retry & Fallback**: Rate-limited requests are retried with backoff, then the next provider is tried.

---

## ▶️ YouTube Videos and Playlists

Open **YouTube** in the header and paste a link.

- **A video** (`youtube.com/watch?v=…`, `youtu.be/…`, Shorts, embeds and live links all work): click **Download Captions** to get one Markdown file named after the video.
- **A playlist** (`youtube.com/playlist?list=…`): click **Load Playlist** to see its videos, tick the ones you want (all are selected by default) and download them as one ZIP, one Markdown file per video, numbered in playlist order. If you paste a video opened from a playlist, the page offers to load the whole playlist instead.

Good to know:

- Works with any public or unlisted video or playlist that has captions, including auto-generated ones. Playlists list up to 500 videos.
- Videos are fetched one at a time with a short pause, so YouTube doesn't rate-limit you. In AI notes mode each video takes about 20–60 seconds.
- Uses the same mode as Udemy: raw captions by default, or AI notes when **AI Transformed Notes** is selected in Settings (same providers and keys).
- No YouTube account or API key is needed.

---

## ✨ Features

- 📝 **Captions by Default**: Raw lecture captions as Markdown — no API key or AI credits needed
- ▶️ **YouTube Videos and Playlists**: Paste a video link for one file, or a playlist link to pick videos and get one ZIP
- 🍪 **Automatic Cookie Detection**: On local runs, your Udemy login is found in your browser and filled in for you
- 🤖 **Optional AI Notes**: Claude (auto-detected Claude Code CLI, or an API key), Groq or Gemini, with your own custom prompt
- 📚 **Organized Output**: ZIP files structured by chapters and lecture indices; choose **one file per lecture** or **one file per section**
- 📦 **One-Click Export**: Batch download entire chapters as a single ZIP
- 📊 **Real-Time Progress**: Lecture-by-lecture status, with the reason shown when something fails
- 📜 **Generation History**: Track all your past sessions in the History page, with download filenames
- 💾 **Local Cache**: Your cookie, keys, course list and history stay in your browser storage
- 🚀 **Efficient**: Course data is fetched once and reused across all lectures

| Output format | Generation history |
|:---:|:---:|
| <img src="https://raw.githubusercontent.com/vikas9dev/NoteSynth/main/public/img/settings-output-format.png" alt="Settings, Output Format tab: one file per lecture (default) or one file per section" width="400"> | <img src="https://raw.githubusercontent.com/vikas9dev/NoteSynth/main/public/img/generation-history.png" alt="Generation History page listing past sessions with lecture counts and ZIP filenames" width="400"> |

---

## ⚙️ Configuration Reference (All Optional)

Everything can be done from the app. These environment variables are only for server operators — set them with `-e` in Docker or in a `.env.local` file when running locally.

| Variable | Mode | Description |
|----------|------|-------------|
| `BROWSER_COOKIE_AUTODETECT` | Captions | Set to `false` to disable automatic cookie detection |
| `ANTHROPIC_API_KEY` | AI Notes | Server-wide default Claude API key (a key in Settings takes precedence) |
| `GROQ_API_KEY` | AI Notes | Server-wide default Groq key |
| `GEMINI_API_KEY` | AI Notes | Server-wide default Gemini key |
| `GEMINI_MODEL` | AI Notes | Model for Gemini calls (default: `gemini-2.5-flash`) |
| `CLAUDE_MODEL` | AI Notes | Model for Claude API calls (default: `claude-opus-5-5`) |
| `CLAUDE_CLI_ENABLED` | AI Notes | Set to `false` to never use the Claude Code CLI |
| `CLAUDE_CLI_PATH` | AI Notes | Path to the `claude` binary (default: `claude` on `PATH`) |
| `LOCAL_FEATURES` | Both | Set to `false` to turn off cookie detection and the Claude Code CLI (the Docker image does) |
| `LOG_DIR` | Both | Folder for server log files (default: `logs/`) |
| `LOG_TO_FILE` | Both | Set to `false` to log to the console only |

Example — a shared Docker server with a default Claude key for everyone:

```bash
docker run -p 3000:3000 -e ANTHROPIC_API_KEY=your_claude_key vikas9dev/notesynth
```

---

## 🧾 Logs

Server logs are written to `logs/notesynth-YYYY-MM-DD.log` (one JSON entry per line). Change the folder with `LOG_DIR`, or disable file logging with `LOG_TO_FILE=false`. Cookies, API keys and signed caption-URL tokens are never logged.

---

## 📚 Example

See NoteSynth in action! This repository was created using NoteSynth to generate notes from an AWS certification course:

**[AWS_SAA-C03](https://github.com/vikas9dev/AWS_SAA-C03)** - AWS Certified Solutions Architect Associate Certification notes generated with NoteSynth.

---

## 🛠️ Development

```bash
npm run lint
npm run build
```

---

## 🤝 Contributing

Bug reports, ideas and pull requests are welcome — see [CONTRIBUTING.md](https://github.com/vikas9dev/NoteSynth/blob/main/CONTRIBUTING.md). Please report security problems privately ([SECURITY.md](https://github.com/vikas9dev/NoteSynth/blob/main/SECURITY.md)).

If NoteSynth saves you time, a ⭐ on [GitHub](https://github.com/vikas9dev/NoteSynth) helps others find it.

## 📄 License

[MIT](https://github.com/vikas9dev/NoteSynth/blob/main/LICENSE)
