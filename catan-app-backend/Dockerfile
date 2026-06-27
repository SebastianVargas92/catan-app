# Stage 1: Build Image
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Runtime Image
FROM node:20-alpine AS runner

WORKDIR /usr/src/app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --only=production

# Copy built bundles from builder stage
COPY --from=builder /usr/src/app/dist ./dist

# Create standard unprivileged system user for security
USER node

EXPOSE 3000

CMD ["node", "dist/main"]
