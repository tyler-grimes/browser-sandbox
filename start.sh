#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}==================================${NC}"
echo -e "${BLUE}Browser Sandbox Startup Script${NC}"
echo -e "${BLUE}==================================${NC}"
echo ""

# Check if .env exists in backend
if [ ! -f "backend/.env" ]; then
    echo -e "${GREEN}Creating backend/.env file...${NC}"
    cp backend/.env.example backend/.env
    echo "⚠️  Please add your OpenAI API key to backend/.env before proceeding"
    exit 1
fi

# Check if node_modules exist
if [ ! -d "backend/node_modules" ]; then
    echo -e "${GREEN}Installing backend dependencies...${NC}"
    cd backend && npm install && cd ..
fi

if [ ! -d "frontend/node_modules" ]; then
    echo -e "${GREEN}Installing frontend dependencies...${NC}"
    cd frontend && npm install && cd ..
fi

echo -e "${GREEN}Starting servers...${NC}"
echo ""
echo "Backend will run on: http://localhost:3001"
echo "Frontend will run on: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop both servers"
echo ""

# Start both servers
trap 'kill 0' EXIT
cd backend && npm run dev &
cd frontend && npm start &
wait
