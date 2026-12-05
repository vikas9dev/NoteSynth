# Building and Publishing Docker Image

This guide covers how to build, test, and publish the NoteSynth Docker image.

---

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) installed
- [Docker Hub](https://hub.docker.com/) account (for publishing)
- No API key is needed to build or run the image. AI-notes keys (Claude, Groq or Gemini) are entered by users in the app's **Settings** page

---

## CI/CD: GitHub Actions with Release Please

We use **[release-please](https://github.com/googleapis/release-please)** for automated versioning and **GitHub Actions** for Docker builds.


### How It Works

1. **Push commits to main** using [Conventional Commits](https://www.conventionalcommits.org/):
   ```bash
   git commit -m "feat: add history page"    # → bumps MINOR
   git commit -m "fix: correct LLM status"   # → bumps PATCH
   git commit -m "feat!: breaking change"    # → bumps MAJOR
   ```

2. **Release Please creates a Release PR** automatically with:
   - Version bump in `package.json`
   - Generated CHANGELOG

3. **Merge the Release PR** when ready → creates the tag and GitHub Release, and builds the Docker image with version tags

### Workflows

| Workflow | File | Trigger | Action |
|----------|------|---------|--------|
| Release Please | `release-please.yml` | Push to main | Creates/updates the Release PR, or creates the release when that PR is merged; then calls the Docker build |
| Docker Build | `docker-publish.yml` | Called by Release Please, or run manually | Builds and pushes the image, then syncs `README.md` to Docker Hub |

The Docker build is called from the Release Please workflow, not triggered by the `release` event: releases created with the default `GITHUB_TOKEN` don't start other workflows.

### Docker Tags Created

| Event | Tags | Platforms |
|-------|------|-----------|
| Push to main | `vikas9dev/notesynth:latest` | `linux/amd64` |
| Push to main that creates a release (e.g. 1.2.0) | `vikas9dev/notesynth:latest`, `:1.2.0`, `:1.2` | `linux/amd64`, `linux/arm64` |
| Manual run on another branch | `vikas9dev/notesynth:sha-<commit>` | `linux/amd64` |

### Required GitHub Secrets

**Option 1: Per-Repository** (Settings → Secrets → Actions)

**Option 2: Organization-wide** (Recommended if you have multiple repos)
- Go to `github.com/[your-username]/settings/secrets/actions`
- Add secrets and select which repos can access them

Secrets needed:
- `DOCKERHUB_USERNAME`: Your Docker Hub username
- `DOCKERHUB_TOKEN`: Docker Hub access token (create at https://hub.docker.com/settings/security)

---

## Release Checklist

With release-please, releasing is simple:

1. **Write commits** using conventional commit format
   ```bash
   git commit -m "feat: add new feature"
   git push origin main
   ```

2. **Review the Release PR** created by release-please

3. **Merge the Release PR** → automatically creates tag, GitHub Release, and Docker image

4. **Verify on Docker Hub** at https://hub.docker.com/r/vikas9dev/notesynth/tags

---

## Manual Build & Publish (Alternative)

If you prefer not to use CI/CD, here's how to build and publish manually.

### Building the Image

```bash
# Basic build
docker build -t notesynth .

# Build with version from package.json
VERSION=$(node -p "require('./package.json').version")
docker build --build-arg VERSION=$VERSION -t notesynth:latest -t notesynth:$VERSION .
```

### Testing Locally

```bash
# Run the container (captions work out of the box; AI keys are entered in Settings)
docker run -p 3000:3000 notesynth

# Run in detached mode
docker run -d -p 3000:3000 --name notesynth-app notesynth

# View logs
docker logs notesynth-app

# Stop
docker stop notesynth-app && docker rm notesynth-app
```

### Publishing to Docker Hub

```bash
# Login
docker login

# Tag and push
VERSION=$(node -p "require('./package.json').version")
docker tag notesynth:latest YOUR_USERNAME/notesynth:latest
docker tag notesynth:$VERSION YOUR_USERNAME/notesynth:$VERSION
docker push YOUR_USERNAME/notesynth:latest
docker push YOUR_USERNAME/notesynth:$VERSION
```

---

## Environment Variables

None are required. API keys are normally entered by each user in **Settings → Download Content → AI Transformed Notes** and saved in their browser. Set these only to provide server-wide default keys:

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | No | Server-wide Claude API key |
| `GROQ_API_KEY` | No | Server-wide Groq API key |
| `GEMINI_API_KEY` | No | Server-wide Gemini API key |
| `GEMINI_MODEL` | No | Model for Gemini calls (default: `gemini-2.5-flash`) |
| `CLAUDE_MODEL` | No | Model for Claude API calls (default: `claude-opus-5-5`) |
| `LOG_DIR` / `LOG_TO_FILE` | No | Server log folder (default: `logs/`) / set `false` to disable file logs |
| `PORT` | No | Port to run on (default: 3000) |
| `NODE_ENV` | No | Environment mode (default: production) |

The image does not include the Claude Code CLI, so Claude in Docker always uses an API key.

---

## Docker Compose

For easier local development:

```bash
# Optional: export ANTHROPIC_API_KEY / GROQ_API_KEY / GEMINI_API_KEY for server-wide keys
docker-compose up --build

# Run in background
docker-compose up -d --build

# Stop
docker-compose down
```
