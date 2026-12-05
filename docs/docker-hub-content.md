# Docker Hub Content Guide

What appears on the [vikas9dev/notesynth](https://hub.docker.com/r/vikas9dev/notesynth) Docker Hub page, and where it comes from.

---

## Synced automatically

After every successful image build on `main`, the **Docker Build and Publish** workflow (`.github/workflows/docker-publish.yml`) updates Docker Hub with:

| Docker Hub field | Source |
|------------------|--------|
| **Repository overview** | `README.md` in this repository |
| **Short description** | the `short-description` input of the *Docker Hub Description* step |

Don't edit these on Docker Hub: the next build overwrites them. Change `README.md` or the workflow instead.

Because the same README is shown on Docker Hub, use absolute image URLs in it (`https://raw.githubusercontent.com/vikas9dev/NoteSynth/main/public/img/...`), not relative paths.

The current short description (89 of 100 characters):

```
Udemy and YouTube captions as Markdown, with optional AI notes via Claude, Groq or Gemini
```

---

## Set once by hand

**Category:** on the repository page, click the edit icon next to the categories and pick **Education** or **Developer Tools**. The workflow doesn't manage categories.

---

## Tags

Tags are created by the workflow; see [docker-guide.md](docker-guide.md#docker-tags-created).

| Tag | Meaning |
|-----|---------|
| `latest` | Latest build of `main` |
| `1.2.0` | A specific release |
| `1.2` | Latest patch of a minor release |

The full list is at [hub.docker.com/r/vikas9dev/notesynth/tags](https://hub.docker.com/r/vikas9dev/notesynth/tags).

---

## License

The repository doesn't include a license file yet. See the [GitHub repository](https://github.com/vikas9dev/NoteSynth) for current terms.

---

## Checking it

After a push to `main`, once the workflow finishes:

1. The overview on Docker Hub matches `README.md`, and its images load.
2. The short description appears under the repository name.
3. The new tags are listed on the Tags page.
