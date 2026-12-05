# Docker Hub Content Guide

This document contains the content you need to add to your Docker Hub repository.

---

## 1. Repository Description

**Short Description (for the main description field - max 100 characters):**

```
Download Udemy course captions as Markdown, with optional AI notes via Claude, Groq or Gemini
```

**Character count: 93 characters** ✅

---

## 2. Category

**Recommended Category:**
- **Education** or **Developer Tools**

---

## 3. Repository Overview

**Copy this entire section into the "Repository overview" field on Docker Hub:**

```markdown
# NoteSynth

Download Udemy course captions as clean Markdown files, organized by chapters and lectures in one ZIP. Optionally turn them into AI-generated study notes with Claude, Groq or Gemini.

## 🚀 Quick Start

```bash
docker run -p 3000:3000 vikas9dev/notesynth
```

Then open [http://localhost:3000](http://localhost:3000) in your browser. No API key or config file is needed.

## 📋 Prerequisites

- **Udemy Account**: You'll need to be enrolled in the Udemy courses you want to download
- **For AI notes (optional)**: a Claude, Groq or Gemini API key, entered in the app's **Settings** page

## 🔑 AI Keys

Open **Settings → Download Content → AI Transformed Notes** and paste a key:

- **Claude** (default): [Claude Console](https://platform.claude.com/settings/keys)
- **Groq**: [Groq Console](https://console.groq.com/keys)
- **Gemini**: [Google AI Studio](https://aistudio.google.com/apikey)

Keys are saved in your browser and sent to your NoteSynth container only when generating notes. They are never logged.

## 🔧 Environment Variables

All optional. Use the key variables only if you want server-wide default keys for everyone using the container.

| Variable | Description | Default |
|----------|-------------|---------|
| `ANTHROPIC_API_KEY` | Server-wide Claude API key | — |
| `GROQ_API_KEY` | Server-wide Groq API key | — |
| `GEMINI_API_KEY` | Server-wide Gemini API key | — |
| `CLAUDE_MODEL` | Model for Claude API calls | `claude-opus-5-5` |
| `PORT` | Port to run the application on | `3000` |
| `NODE_ENV` | Environment mode | `production` |

## 💻 Usage Examples

### Basic Run

```bash
docker run -p 3000:3000 vikas9dev/notesynth
```

### Using Docker Compose

Create a `docker-compose.yml`:
```yaml
services:
  notesynth:
    image: vikas9dev/notesynth
    ports:
      - "3000:3000"
```

Run with:
```bash
docker-compose up
```

### Run in Background (Detached Mode)

```bash
docker run -d -p 3000:3000 --name notesynth-app vikas9dev/notesynth
```

View logs:
```bash
docker logs notesynth-app
```

Stop the container:
```bash
docker stop notesynth-app
docker rm notesynth-app
```

## 📖 How to Use

1. **Get Your Udemy Cookie**:
   - Log in to [Udemy.com](https://www.udemy.com)
   - Open Developer Tools (F12)
   - Go to the Network tab
   - Make any request (like clicking on a course)
   - Find the request headers and copy the entire cookie value

2. **Use the Application**:
   - Open http://localhost:3000
   - Paste your Udemy cookie in the input field
   - Click "Save & Load Courses" to fetch your courses
   - Select a course from the grid
   - Click "Select Lectures" to go to the curriculum page
   - Select the chapters/lectures you want
   - Click "Download Captions" (or "Generate Notes" when AI notes are enabled in Settings)
   - Monitor the progress panel
   - The ZIP file will download automatically when complete

## ✨ Features

- 📝 **Captions by Default**: Raw captions as Markdown, no API key needed
- 🤖 **Optional AI Notes**: Claude, Groq or Gemini turn captions into well-structured notes, with keys entered in Settings
- 📚 **Organized Output**: Notes are organized by chapters and lectures in a ZIP file
- 🎨 **Clean Markdown**: Generates clean, readable markdown with proper formatting
- 🔍 **Smart Formatting**: Automatically detects and styles tips, warnings, examples, and notes
- 📦 **Easy Export**: Downloads all notes as a single ZIP file

## 🏷️ Available Tags

- `latest` - Latest stable release
- `1.0.0` - Specific version tag

## 📚 Example

See NoteSynth in action! This repository was created using NoteSynth to generate notes from an AWS certification course:

- **[AWS_SAA-C03](https://github.com/vikas9dev/AWS_SAA-C03)** - AWS Certified Solutions Architect Associate Certification notes generated with NoteSynth

This is a real-world example of how NoteSynth can transform Udemy course captions into well-structured, study-ready markdown notes organized by chapters and lectures.

## 🔗 Links

- **GitHub**: [vikas9dev/NoteSynth](https://github.com/vikas9dev/NoteSynth)
- **Live Demo**: [https://clever-liger-2e7c60.netlify.app/](https://clever-liger-2e7c60.netlify.app/)

## 📝 Notes

- Caption downloads need no API key; AI notes need a Claude, Groq or Gemini key entered in Settings
- You must be enrolled in Udemy courses to generate notes
- The cookie and API keys are stored in your browser and sent only to your NoteSynth container, which uses them to talk to Udemy and the AI provider
- For best performance when downloading multiple lectures, run locally or use Docker

## 🐛 Troubleshooting

### Container won't start

Check logs:
```bash
docker logs notesynth-app
```

### AI notes fall back to raw captions

No AI provider is available. Add a Claude, Groq or Gemini key in **Settings → Download Content → AI Transformed Notes**. The progress table shows the exact reason (for example, "Claude API key is invalid").

### Port already in use

Use a different port:
```bash
docker run -p 3001:3000 vikas9dev/notesynth
```

## 📄 License

[Add your license information here]
```

---

## 📝 Step-by-Step Instructions

### Adding Description

1. Go to your Docker Hub repository: `https://hub.docker.com/r/vikas9dev/notesynth`
2. Click the **"Add a description"** button (or edit icon) next to the repository name
3. Paste the short description from section 1 above
4. Click **Save**

### Adding Category

1. On the same page, click **"Add a category"** button (or edit icon)
2. Select **"Education"** or **"Developer Tools"** from the dropdown
3. Click **Save**

### Adding Overview

1. Scroll down to the **"Repository overview"** section on the left panel
2. Click the **"Add overview"** button
3. Paste the entire content from section 3 above (the markdown content)
4. Click **Save** or **Update**

---

## ✅ Verification

After adding all content, verify:

1. **Description** appears next to the repository name
2. **Category** is visible in the repository metadata
3. **Overview** displays in the public view of your repository
4. All code blocks and formatting render correctly

---

**Note**: The overview will be visible to anyone viewing your repository, so make sure all information is accurate and up-to-date.

