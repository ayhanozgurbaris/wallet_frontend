# Frontend imajı. İki aşamalı (multi-stage) build:
#   1) build:   Node ile "npm run build" → dist/ (sadece statik HTML, JS, CSS)
#   2) runtime: nginx dist/'i sunar ve /api isteklerini backend'e iletir
# Son imajda Node, node_modules ve kaynak kod yoktur; sadece nginx + derlenmiş dosyalar.

# ---------- 1) build ----------
FROM node:20-alpine AS build
WORKDIR /src

# Önce sadece package dosyaları: bağımlılıklar değişmedikçe "npm ci" katmanı önbellekten gelir,
# sadece kod değişince build hızlı olur.
COPY package.json package-lock.json ./
# npm ci: package-lock.json'daki sürümleri birebir kurar (npm install gibi lock'u güncellemez).
RUN npm ci

COPY . .
RUN npm run build

# ---------- 2) runtime ----------
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dist /usr/share/nginx/html
EXPOSE 80
