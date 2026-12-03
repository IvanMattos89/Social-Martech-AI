FROM node:22-alpine AS build
WORKDIR /app/frontend
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm test && npm run build
FROM nginxinc/nginx-unprivileged:1.28-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/public/dashboard /usr/share/nginx/html/dashboard
EXPOSE 8080
