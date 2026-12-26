# syntax=docker/dockerfile:1
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Same-origin path; nginx forwards it to the private backend.
ARG VITE_APP_API_URL=/api/v1
ENV VITE_APP_API_URL=$VITE_APP_API_URL NODE_OPTIONS=--max-old-space-size=1024
RUN npm run build

FROM nginx:alpine
RUN sed -i 's/^worker_processes .*/worker_processes 1;/' /etc/nginx/nginx.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
