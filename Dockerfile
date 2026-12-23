FROM node:22-alpine

ENV NODE_ENV=production PORT=3000
WORKDIR /app

COPY --chown=node:node package.json server.js game.js config.js ./
COPY --chown=node:node public ./public
RUN mkdir -p /app/data && chown -R node:node /app

USER node
EXPOSE 3000
VOLUME ["/app/data"]

CMD ["node", "server.js", "--no-tunnel"]
