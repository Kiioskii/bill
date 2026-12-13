# --- build: statyczny bundle Vite ---
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Zmienne VITE_* są wkompilowywane w bundle przy buildzie (frontend/.env albo build args).
# To wartości publiczne (trafiają do przeglądarki) – w .env frontendu nie trzymaj sekretów.
ARG VITE_API_URL
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build

# --- runtime: nginx bez roota (port 8080), tylko pliki z dist/ ---
FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
