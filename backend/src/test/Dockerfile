FROM node:26-alpine AS builder
WORKDIR ./app
COPY package.json package-lock.json
RUN npm install
COPY . .
from nginx:alpine
FROM nginx:alpine
COPY --from=builder /app /usr/share/nginx/html
EXPOSE 80