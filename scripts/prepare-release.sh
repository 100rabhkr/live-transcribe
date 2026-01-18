#!/bin/bash

# Prepare release script
set -e

echo "🔍 Running pre-release checks..."

# Check git status
if [[ -n $(git status -s) ]]; then
  echo "❌ Working directory not clean"
  exit 1
fi

# Run tests
echo "🧪 Running tests..."
npm test

# Type check
echo "📝 Type checking..."
npm run typecheck

# Lint
echo "🔍 Linting..."
npm run lint

# Build
echo "🔨 Building..."
npm run build

# Verify build
if [ ! -d "dist" ]; then
  echo "❌ Build failed"
  exit 1
fi

echo "✅ All checks passed!"
echo "Ready to publish!"
