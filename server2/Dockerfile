# Stage 1: Build stage
FROM node:22-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./
COPY prisma ./prisma/

# Install all dependencies (including devDependencies for compiling TS)
RUN npm ci

# Generate the Prisma client
RUN npx prisma generate

# Copy TypeScript configuration and source code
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

# Copy the generated Prisma client files from builder stage
COPY --from=builder /usr/src/app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /usr/src/app/node_modules/@prisma/client ./node_modules/@prisma/client

# Copy transpiled code and prisma schema files
COPY --from=builder /usr/src/app/dist ./dist
COPY prisma ./prisma/

# Ensure non-root node user has ownership of the application directory
RUN chown -R node:node /usr/src/app

# Run as non-privileged node user
USER node

# Expose port
EXPOSE 5002

# Run server (run `npm run prisma:push` / migrations during release/CI rather than every container restart)
CMD ["node", "dist/server.js"]
