# TradeBULL multi-stage production build
FROM node:20-bookworm-slim AS frontend-build
WORKDIR /app/frontend
COPY frontend/package.json ./
RUN npm install --legacy-peer-deps --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM node:20-bookworm-slim AS production
WORKDIR /app

RUN apt-get update -y && apt-get install -y openssl ca-certificates && rm -rf /var/lib/apt/lists/*

# Copy package.json AND prisma schema BEFORE npm install
# (postinstall runs "prisma generate" and needs schema)
COPY backend/package.json ./
COPY backend/prisma ./prisma

RUN npm install --omit=dev --legacy-peer-deps --no-audit --no-fund

# Copy rest of backend source
COPY backend/src ./src

# Ensure client is generated
RUN npx prisma generate

# Frontend static files
COPY --from=frontend-build /app/frontend/dist ./frontend/dist

ENV NODE_ENV=production
ENV PORT=3001
EXPOSE 3001

CMD ["sh", "-c", "npx prisma db push --accept-data-loss && (node prisma/seed.js || true) && node src/index.js"]
