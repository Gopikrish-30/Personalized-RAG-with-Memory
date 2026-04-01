#!/bin/bash

# Personal RAG System - Complete Setup & Run Script

echo "╔════════════════════════════════════════╗"
echo "║  Personal RAG System - Setup Script    ║"
echo "║  Memory-Augmented Learning Assistant   ║"
echo "╚════════════════════════════════════════╝"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Check Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}✗ Node.js is not installed${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Node.js found${NC}"
echo "  Version: $(node --version)"

# Setup Backend
echo -e "\n${YELLOW}Setting up Backend...${NC}"
cd backend
echo "  Installing dependencies..."
npm install

if [ ! -f .env ]; then
    echo "  Creating .env file..."
    cp .env.example .env
    echo -e "${YELLOW}  ⚠ Please update .env with your GROQ_API_KEY${NC}"
fi

cd ..

# Setup Frontend
echo -e "\n${YELLOW}Setting up Frontend...${NC}"
cd frontend
echo "  Installing dependencies..."
npm install

if [ ! -f .env.local ]; then
    echo "  Creating .env.local file..."
    echo "REACT_APP_API_URL=http://localhost:5000/api" > .env.local
fi

cd ..

echo -e "\n${GREEN}✓ Setup Complete!${NC}"

echo -e "\n${YELLOW}To start the application:${NC}"
echo ""
echo "1. Backend (Terminal 1):"
echo "   cd backend && npm run dev"
echo ""
echo "2. Frontend (Terminal 2):"
echo "   cd frontend && npm start"
echo ""
echo "3. Run Experiments (Terminal 3):"
echo "   cd backend && node experiments.js"
echo ""
echo -e "${GREEN}Backend: http://localhost:5000${NC}"
echo -e "${GREEN}Frontend: http://localhost:3000${NC}"
