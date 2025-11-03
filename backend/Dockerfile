# Multi-stage build for Smart City Traffic Backend
FROM node:18-alpine AS base

# Install system dependencies
RUN apk add --no-cache \
    python3 \
    py3-pip \
    build-base \
    postgresql-dev \
    git \
    curl \
    && ln -sf python3 /usr/bin/python

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# ===========================================
# DEVELOPMENT STAGE
# ===========================================
FROM base AS development

# Install all dependencies (including dev dependencies)
RUN npm ci

# Copy source code
COPY src/ ./src/
COPY models/ ./models/

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001

# Change ownership of app directory
RUN chown -R nextjs:nodejs /app
USER nextjs

# Expose port
EXPOSE 3000

# Start development server
CMD ["npm", "run", "dev"]

# ===========================================
# BUILD STAGE
# ===========================================
FROM base AS builder

# Install all dependencies
RUN npm ci

# Copy source code
COPY src/ ./src/
COPY models/ ./models/

# Build application
RUN npm run build

# ===========================================
# PRODUCTION STAGE
# ===========================================
FROM base AS production

# Install production dependencies only
RUN npm ci --only=production && npm cache clean --force

# Copy built application
COPY --from=builder /app/dist ./dist

# Copy package files for metadata
COPY package*.json ./

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001

# Create app directory and set ownership
RUN mkdir -p /app && chown -R nextjs:nodejs /app
USER nextjs

# Add health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:3000/api/health || exit 1

# Expose port
EXPOSE 3000

# Set environment
ENV NODE_ENV=production

# Start application
CMD ["npm", "start"]

# ===========================================
# AI/ML STAGE (Optional)
# ===========================================
FROM python:3.9-slim AS ai-builder

# Install Python dependencies for AI/ML
RUN pip install --no-cache-dir \
    tensorflow==2.13.0 \
    numpy==1.24.3 \
    pandas==2.0.3 \
    scikit-learn==1.3.0 \
    matplotlib==3.7.2 \
    seaborn==0.12.2 \
    jupyter==1.0.0 \
    notebook==6.5.4

# Set working directory
WORKDIR /app

# Copy AI/ML code
COPY ai-engine/ ./ai-engine/

# ===========================================
# LIGHTWEIGHT PRODUCTION IMAGE
# ===========================================
FROM node:18-alpine AS production-slim

# Install curl for health checks
RUN apk add --no-cache curl

# Create app directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install production dependencies
RUN npm ci --only=production && npm cache clean --force

# Copy built application
COPY --from=builder /app/dist ./dist

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001

# Set ownership
RUN chown -R nextjs:nodejs /app
USER nextjs

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:3000/api/health || exit 1

# Expose port
EXPOSE 3000

# Environment
ENV NODE_ENV=production

# Start
CMD ["npm", "start"]

# Default target
FROM production
