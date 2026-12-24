FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY public public
COPY intro.mjs verification.mjs index.html sw.js account.jsx build.mjs client.jsx server.mjs engine.mjs quota.mjs history.mjs ./
RUN npm run build && mkdir /data && chown node /data
# Limit concurrent memory-intensive password hashes on small containers.
ENV DB=/data/pulse.db UV_THREADPOOL_SIZE=1 MALLOC_ARENA_MAX=2
ENV AI_MODEL=gemini-3.1-flash-lite AI_URL=https://generativelanguage.googleapis.com/v1beta/openai/chat/completions
USER node
EXPOSE 3000
CMD ["node","--max-old-space-size=48","server.mjs"]
