FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY public public
COPY client.jsx server.mjs engine.mjs quota.mjs history.mjs ./
RUN npm run build && mkdir /data && chown node /data
ENV DB=/data/pulse.db
USER node
EXPOSE 3000
CMD ["node","server.mjs"]
