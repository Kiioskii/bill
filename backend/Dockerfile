# --- build ---
FROM node:22-alpine AS build
WORKDIR /app
# promptfoo (pkt 26) ciągnie Playwrighta; nie pobieraj Chromium podczas builda
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

# --- runtime ---
FROM node:22-alpine
# pdftohtml (generowanie quizu z PDF, pkt 16)
RUN apk add --no-cache poppler-utils
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/main"]
