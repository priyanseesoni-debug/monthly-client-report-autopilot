FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN --mount=type=secret,id=ca if [ -f /run/secrets/ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/ca; fi; npm ci
COPY . .
RUN BUILD_CONTAINER=1 npm run build
FROM node:24-bookworm-slim
WORKDIR /app
COPY --from=0 /app/.next/standalone .
COPY --from=0 /app/.next/static ./.next/static
COPY --from=0 /app/public ./public
ENV HOSTNAME=0.0.0.0
CMD ["node","server.js"]
