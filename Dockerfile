# Multi-stage Dockerfile for production build
FROM node:20-alpine AS base

# Server build stage
FROM base AS server-build
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci
COPY server/ ./
RUN npm run build

# Client build stage
FROM base AS client-build
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Production stage
FROM base AS production
WORKDIR /app

# Copy server build
COPY --from=server-build /app/server/dist ./dist
COPY --from=server-build /app/server/package*.json ./
RUN npm ci --only=production

# Copy client build
COPY --from=client-build /app/client/dist ./public

# Create uploads directory
RUN mkdir -p uploads

EXPOSE 5000

CMD ["node", "dist/app.js"]
