# NoteSynth

Download **Udemy course captions** as clean, organized Markdown files — one ZIP, structured by chapters and lectures. No API key needed.

Want more? Optionally turn those captions into **AI-generated study notes** using **Groq Cloud** or **Google's Gemini API**.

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

Choose one of the following methods to set up NoteSynth.

### Prerequisites

- **Udemy Account**: You need to be enrolled in the Udemy courses you want to download
- **Udemy Cookie**: Required to access course content (detected automatically on local runs, or see instructions below)
- **AI API Keys** *(optional, only for AI notes)*:
  - **Groq (Recommended for Speed)**: Get a free key from [Groq Console](https://console.groq.com/keys)
  - **Gemini (Stable)**: Get a free key from [Google AI Studio](https://aistudio.google.com/apikey)

### Option 1: Docker (Recommended)

**Docker Hub:** [vikas9dev/notesynth](https://hub.docker.com/r/vikas9dev/notesynth)

#### Quick Start (captions)

```bash
docker run -p 3000:3000 vikas9dev/notesynth
```

#### With AI notes enabled

```bash
docker run -p 3000:3000 \
  -e GROQ_API_KEY=your_groq_key \
  -e GEMINI_API_KEY=your_gemini_key \
  vikas9dev/notesynth
```

#### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `GROQ_API_KEY` | Only for AI notes* | Your Groq key (primary AI provider) |
| `GEMINI_API_KEY` | Only for AI notes* | Your Gemini key (fallback AI provider) |
| `BROWSER_COOKIE_AUTODETECT` | No | Set to `false` to disable automatic cookie detection (local runs only) |
| `LOG_DIR` | No | Folder for server log files (default: `logs/`) |
| `LOG_TO_FILE` | No | Set to `false` to log to the console only |

*\*For AI notes, at least one AI key must be provided. If both are provided, NoteSynth uses Groq first and falls back to Gemini if rate limits are hit. Caption downloads need no keys.*

---

### Option 2: Local Development

#### Installation

```bash
npm install
```

#### Configuration (optional, only for AI notes)

Create a `.env.local` file in the root directory:

```env
GROQ_API_KEY=your_groq_key_here
GEMINI_API_KEY=your_gemini_key_here
```

#### Running the Application

```bash
npm run dev
```

The application will be available at http://localhost:3000

---

## 📖 How to Download Captions

1. **Step 1: Get Your Udemy Cookie**
   - **Automatic (local runs only):** when NoteSynth runs on the same machine as your browser (`npm run dev` / `npm start`, Node 22.5+), it checks Chrome, Chromium, Brave, Edge and Firefox for a logged-in Udemy session and pre-fills the cookie for you. This works on Linux and macOS; on Windows only Firefox is supported. Docker and remote deployments skip it. It only answers requests made to `localhost`. Set `BROWSER_COOKIE_AUTODETECT=false` to turn it off.
   - **Manual:**
     - Log in to [Udemy.com](https://www.udemy.com)
     - Open Developer Tools (F12) > Network Tab
     - Click on any course to trigger a request
     - Copy the value of the `cookie` header.

2. **Step 2: Download**
   - Click **"Save & Load Courses"**
   - Select your course and pick the lectures you want.
   - Click **"Download Captions"** (the button reads **"Generate Notes"** when AI mode is selected).
   - A ZIP file of Markdown caption files downloads automatically when completed.

### Features

- 📝 **Captions by Default**: Download raw lecture captions as Markdown — fast, and no API key or AI credits needed.
- 🍪 **Automatic Cookie Detection**: On local runs, your Udemy login is found in your browser and filled in for you.
- 📚 **Organized Output**: ZIP files structured by chapters and lecture indices; choose **Chapter-based** or **Section-based** files.
- 📦 **One-Click Export**: Batch download entire chapters as a single ZIP.
- 📊 **Real-Time Progress**: Watch lecture-by-lecture progress with live status updates.
- 📜 **Generation History**: Track all your past sessions in the dedicated History page with download filenames.
- 💾 **Local Cache**: Stores your cookie, course list, and history in your browser storage.
- 🤖 **Optional AI Notes**: Turn captions into structured notes with Groq (Llama 3.3) or Google Gemini, using your own custom prompt.

### Why Captions?

- **Faster Downloads**: No AI calls, so downloads are nearly instant
- **No API Credits Used**: Nothing to set up, no rate limits to hit
- **Use Your Preferred AI**: Process the raw captions with AI-powered tools like:
  - **[Cursor](https://cursor.sh/)** - AI-first code editor
  - **[Antigravity](https://www.antigravity.ai/)** - AI coding assistant
  - **ChatGPT**, **Claude**, or any other AI tool of your choice

> 💡 **Pro Tip**: Download captions in bulk, then use your IDE's AI features to generate customized notes with your own prompts!

---

## 🤖 AI Notes (Optional)

Prefer NoteSynth to write the notes for you? Switch to AI mode:

1. Add `GROQ_API_KEY` and/or `GEMINI_API_KEY` (see [Setup](#-setup))
2. Go to **Settings** → **Download Content** tab
3. Select **"AI Transformed Notes"** and click **Save**
4. Optionally edit the AI prompt and output format in the other Settings tabs
5. Generate as usual — each lecture's captions are rewritten into structured Markdown notes, with **Tips**, **Warnings**, and **Examples** highlighted

### AI Stability & Rate Limiting

NoteSynth is built to handle the aggressive rate limits of free-tier AI providers:

- ⏳ **Intelligent Throttling**: The app automatically waits 4 seconds between requests to stay within free-tier limits (RPM).
- 🔄 **Auto-Fallback**: If one provider (e.g., Groq) is busy, the app automatically switches to the next available provider (e.g., Gemini).
- 🚀 **Efficiency**: Udemy course data is fetched once and reused across all lectures, reducing unnecessary network overhead.

---

## 🧾 Logs

Server logs are written to `logs/notesynth-YYYY-MM-DD.log` (one JSON entry per line). Change the folder with `LOG_DIR`, or disable file logging with `LOG_TO_FILE=false`. Cookies and signed caption-URL tokens are never logged.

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