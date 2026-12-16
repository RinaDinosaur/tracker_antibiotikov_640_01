# ---------- Сборка ----------
FROM node:22-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run lint && npm run build

# ---------- Раздача ----------
FROM nginx:1.27-alpine
# При старте образ nginx подставит API_HOST в шаблон; переменные самого nginx не трогаем.
ENV API_HOST=api NGINX_ENVSUBST_FILTER=^API_HOST$
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --chmod=755 basic-auth.sh /docker-entrypoint.d/30-basic-auth.sh
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
