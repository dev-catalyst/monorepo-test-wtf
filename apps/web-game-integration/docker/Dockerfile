# Build stage
FROM node:22-alpine AS builder

# Install build dependencies
RUN apk add --no-cache g++ make python3

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY nx.json ./
COPY tsconfig*.json ./
COPY libs ./libs

# Install all dependencies (including dev dependencies for building)
RUN npm ci --ignore-scripts

# Copy configuration files needed by NX and build process
COPY eslint.config.mjs ./

# Copy only necessary files for build
# This improves cache hits - changes to unrelated files won't invalidate this layer
COPY apps/web-game-integration ./apps/web-game-integration

# Build the specific service
RUN npx nx sync && npx nx build web-game-integration --configuration=production

# Production stage
FROM node:22-alpine AS runner

RUN apk add --no-cache dumb-init

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001 -G nodejs

WORKDIR /app

# Copy package files for production
COPY --from=builder --chown=nextjs:nodejs /app/package*.json ./

# Copy built Next.js application
COPY --from=builder --chown=nextjs:nodejs /app/apps/web-game-integration/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/web-game-integration/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/web-game-integration/public ./public

# Switch to non-root user
USER nextjs

# Expose the application port
EXPOSE 3000

# Set environment variables
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD node -e "require('http').get('http://127.0.0.1:3000/api/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1); }).on('error', () => { process.exit(1); });"

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start the Next.js application
CMD ["node", "server.js"]