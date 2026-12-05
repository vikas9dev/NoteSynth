# Security Policy

## Reporting a vulnerability

Please **don't open a public issue** for security problems. Use GitHub's [private vulnerability reporting](https://github.com/vikas9dev/NoteSynth/security/advisories/new) instead. You'll get a reply as soon as possible, and a fix will be released before details are made public.

## Supported versions

Only the latest release and the `latest` Docker image receive fixes.

## How NoteSynth handles secrets

- **Udemy cookie and API keys** are stored in your browser's local storage and sent to the NoteSynth server only when needed. They are never written to logs.
- **Local-only features** (automatic browser cookie detection and the Claude Code CLI) act with your own logins. They only answer requests made to `localhost`, `npm run dev` / `npm start` listen on `127.0.0.1`, and the Docker image turns them off (`LOCAL_FEATURES=false`). Never expose them to a network.
- **The Claude Code CLI** runs with no tools and no MCP servers, in an empty temporary folder, so lecture text can only produce text.
