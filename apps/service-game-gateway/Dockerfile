# Build stage
FROM node:22-alpine AS builder

# Install build dependencies
RUN apk add --no-cache g++ make python3

WORKDIR /app

# Copy root config and all workspace package.json files for npm ci
COPY package*.json ./
COPY nx.json ./
COPY tsconfig*.json ./

# Workspace package.json files (needed for npm workspace resolution)
COPY libs ./libs

# Install all dependencies (including dev dependencies for building)
RUN npm ci --ignore-scripts

# Copy configuration files needed by NX and build process
COPY eslint.config.mjs ./

# Copy libs source and generate prisma client
COPY libs ./libs
RUN npm run prisma:generate

# Copy service source
COPY apps/service-game-gateway ./apps/service-game-gateway

# Build the specific service
RUN npx nx sync && npx nx build service-game-gateway --configuration=production

# Prune dev dependencies after build
RUN npm prune --production

# Production stage
FROM node:22-alpine AS runner

RUN apk add --no-cache dumb-init

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001 -G nodejs

WORKDIR /app

# Copy package files for production
COPY --from=builder --chown=nestjs:nodejs /app/package*.json ./
COPY --from=builder --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /app/libs ./libs

# Copy built application
# Adjust the dist path based on your NX output configuration
COPY --from=builder --chown=nestjs:nodejs /app/apps/service-game-gateway/dist ./dist

# Copy any additional config files if needed
# COPY --from=builder --chown=nestjs:nodejs /app/apps/service-game-gateway/.env.example ./.env.example

# Switch to non-root user
USER nestjs

# Expose the application port
EXPOSE 1380

# Set environment variables
ENV NODE_ENV=production \
    PORT=1380

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD node -e "require('http').get('http://127.0.0.1:1380/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1); });"

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start the application
# Adjust the main file path based on your build output
CMD ["node", "dist/main.js"]