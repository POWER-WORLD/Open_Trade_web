# Stage 1: Build stage (install all dependencies and build TypeScript)
FROM node:22-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci

# Copy tsconfig and source code
COPY tsconfig.json ./
COPY src ./src/

# Build/compile the project to dist/
RUN npm run build

# Stage 2: Production runner stage
FROM node:22-alpine AS runner

WORKDIR /usr/src/app

ENV NODE_ENV=production

COPY package*.json ./

# Install only production dependencies
RUN npm ci --omit=dev && npm cache clean --force

# Copy compiled files from builder stage
COPY --from=builder /usr/src/app/dist ./dist/

# Change ownership of the app directory to the non-root 'node' user
RUN chown -R node:node /usr/src/app

# Run as non-root user
USER node

# Expose service port
EXPOSE 5001

# Start application using direct execution to ensure signal forwarding (PID 1)
CMD ["node", "dist/server.js"]
