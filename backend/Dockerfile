FROM node:22-slim

# Prisma needs OpenSSL
RUN apt-get update -y \
 && apt-get install -y --no-install-recommends openssl \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV NODE_ENV=production

# Dependencies first, so Docker caches this layer until the package files change
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
# A placeholder URL is only for the build: generate needs the variable to exist, not to connect
RUN npm ci --omit=dev \
 && DATABASE_URL="postgresql://build:build@localhost:5432/build" npx prisma generate

COPY src ./src

USER node
EXPOSE 4000
CMD ["sh", "-c", "npx prisma migrate deploy && node src/server.js"]