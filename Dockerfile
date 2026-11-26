# Nikayia — um só container: servidor + app web.
FROM node:22-alpine
# ffmpeg: grava a marca de água da Nikayia nos vídeos que as pessoas guardam (server/src/download.js)
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY server/package.json ./server/package.json
COPY server/src ./server/src
COPY server/assets ./server/assets
COPY web ./web
ENV NODE_ENV=production PORT=8080 WEB_DIR=/app/web
EXPOSE 8080
USER node
CMD ["node", "server/src/server.js"]
