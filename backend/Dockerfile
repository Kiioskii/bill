# --- build ---
FROM node:22-alpine AS build
WORKDIR /app
# promptfoo (pkt 26) ciągnie Playwrighta; nie pobieraj Chromium podczas builda
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
COPY package.json package-lock.json ./
RUN npm ci
# Słowniki BPE tokenizera (gpt-4 -> cl100k_base, gpt-4o -> o200k_base) pobieramy przy buildzie.
# Biblioteka zapisuje je w node_modules/@microsoft/tiktokenizer/model/ i w runtime nie sięga już
# do internetu (pod w prywatnym subnecie bez NAT, readOnlyRootFilesystem).
RUN node -e "const t=require('@microsoft/tiktokenizer');Promise.all([t.createByModelName('gpt-4'),t.createByModelName('gpt-4o')]).then(()=>console.log('BPE files cached'))"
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
