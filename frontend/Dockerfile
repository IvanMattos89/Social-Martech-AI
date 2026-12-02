FROM node:22-alpine AS build
WORKDIR /app/frontend
COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install --no-audit --no-fund; fi
COPY . .
RUN npm test && npm run build
FROM nginxinc/nginx-unprivileged:1.28-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/public/dashboard /usr/share/nginx/html/dashboard
EXPOSE 8080
