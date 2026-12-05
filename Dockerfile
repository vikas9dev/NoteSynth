# Build stage
FROM node:25-alpine AS builder

# Version argument (passed during build)
ARG VERSION=latest

# Image metadata (visible on Docker Hub)
LABEL org.opencontainers.image.title="NoteSynth"
LABEL org.opencontainers.image.description="Download captions from Udemy courses and YouTube videos as Markdown, with optional AI notes via Claude, Groq or Gemini"
LABEL org.opencontainers.image.documentation="https://github.com/vikas9dev/NoteSynth#option-1-docker-recommended"
LABEL org.opencontainers.image.source="https://github.com/vikas9dev/NoteSynth"
LABEL org.opencontainers.image.version="${VERSION}"

WORKDIR /app

# Copy package files
COPY package.json package-lock.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build the Next.js application
RUN npm run build

# Production stage
FROM node:25-alpine AS runner

WORKDIR /app

# Environment variable documentation (visible in docker inspect)
# API keys are only needed for AI notes (captions download works without them)
ENV NODE_ENV=production
# GEMINI_API_KEY - Optional: Your Gemini API key
# GROQ_API_KEY - Optional: Your Groq API key
# ANTHROPIC_API_KEY - Optional: Your Claude API key

# Create a non-root user for security
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy built assets from builder
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# Set correct permissions
RUN chown -R nextjs:nodejs /app

# Switch to non-root user
USER nextjs

# Expose the port Next.js runs on
EXPOSE 3000

# Set hostname to listen on all interfaces
ENV HOSTNAME="0.0.0.0"
ENV PORT=3000

# The container is reachable from other machines, so turn off the features
# that act with the host user's own logins (browser cookie detection and the
# Claude Code CLI). Neither works inside the container anyway.
ENV LOCAL_FEATURES=false

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/" || exit 1

# Start the application
CMD ["node", "server.js"]

