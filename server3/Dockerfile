# Stage 1: Build stage
FROM node:22-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./

# Install all dependencies (including devDependencies for compiling TS)
RUN npm ci

# Copy TypeScript config and source code
COPY tsconfig.json ./
COPY src ./src/

# Transpile TypeScript code to dist/
RUN npm run build

# Stage 2: Production runner stage
FROM node:22-alpine AS runner

WORKDIR /usr/src/app

ENV NODE_ENV=production

COPY package*.json ./

# Install only production dependencies
RUN npm ci --omit=dev && npm cache clean --force

# Copy built JS code from the builder stage
COPY --from=builder /usr/src/app/dist ./dist

# Ensure non-root node user has ownership of the application directory
RUN chown -R node:node /usr/src/app

# Run as non-privileged node user
USER node

# Expose port
EXPOSE 5003

# Start application using direct execution to ensure signal forwarding (PID 1)
CMD ["node", "dist/server.js"]
