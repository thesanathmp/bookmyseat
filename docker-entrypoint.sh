#!/bin/sh
set -e

echo "🚀 Starting BookMySeat application..."

# Wait for MongoDB and sync schema
echo "⏳ Waiting for MongoDB..."
until npx prisma db push; do
  echo "MongoDB is unavailable - sleeping"
  sleep 5
done

echo "✅ Database ready"

# Generate Prisma client
echo "🔧 Generating Prisma client..."
npx prisma generate

# Initialize database with seed data
echo "📊 Seeding database with initial data..."
node scripts/init-db.cjs

echo "🏁 Starting Next.js server..."
exec node server.js
