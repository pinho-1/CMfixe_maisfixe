FROM node:22-alpine
RUN apk add --no-cache git tzdata
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY servidor.js arranque.js ./
RUN mkdir -p /dados /app/substitui && chown node:node /dados
USER node
ENV NODE_ENV=production
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=90s CMD wget -qO- http://127.0.0.1:8080/saude >/dev/null || exit 1
CMD ["node", "arranque.js"]
