#!/bin/bash

# Installation and Setup Script for AI Job Rejection Predictor
# This script will help you complete the project setup

echo "🚀 Setting up AI Job Rejection Predictor..."

# Create remaining server files
echo "📁 Creating remaining server structure..."

# Routes
mkdir -p server/src/routes
mkdir -p server/src/controllers
mkdir -p server/src/utils
mkdir -p server/src/scripts
mkdir -p server/src/__tests__

# Sample data
mkdir -p sample_data/resumes
mkdir -p sample_data/jobs

# Scripts directory
mkdir -p scripts

# Client structure
mkdir -p client/src/{pages,components,api,hooks,utils,types}
mkdir -p client/public

echo "✅ Directory structure created!"

echo ""
echo "📦 Next steps:"
echo ""
echo "1. Install server dependencies:"
echo "   cd server && npm install"
echo ""
echo "2. Install client dependencies:"
echo "   cd client && npm install"
echo ""
echo "3. Copy environment file:"
echo "   cp server/.env.example server/.env"
echo "   # Edit server/.env with your configuration"
echo ""
echo "4. Start MongoDB (if not using Docker):"
echo "   mongod"
echo ""
echo "5. Run with Docker Compose (recommended):"
echo "   docker-compose up -d"
echo ""
echo "6. OR run locally:"
echo "   # Terminal 1 - Server"
echo "   cd server && npm run dev"
echo "   "
echo "   # Terminal 2 - Client"
echo "   cd client && npm run dev"
echo ""
echo "7. Seed the database:"
echo "   cd server && npm run seed"
echo ""
echo "8. Access the application:"
echo "   Frontend: http://localhost:5173"
echo "   Backend API: http://localhost:5000"
echo "   Health Check: http://localhost:5000/health"
echo ""
echo "✨ Setup script completed!"
