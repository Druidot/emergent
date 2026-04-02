# AI Secretary v9.0 - Product Requirements Document

## Overview
Mobile Expo React Native app replicating an AI Secretary v9.0 HTML dashboard. The app features a dark-themed command center with 4 main tabs, theme customization, and simulated AI feature demonstrations.

## Architecture
- **Frontend**: Expo Router (React Native) with tab navigation
- **Backend**: FastAPI with static seed data endpoints
- **Database**: MongoDB (available, not actively used for static data)

## Features

### 1. Command Center (Dashboard)
- Theme Panel: Dark/Light mode toggle + 5 accent color picker (Amethyst, Cyan, Emerald, Rose, Amber)
- Live Negotiations: Status pills showing active negotiation & confirmed flights
- Feature Cards Grid (3 sections, 4 cards each):
  - **Communication Suite**: Email Manager, Call Handler, Message Manager, Voicemail AI
  - **Scheduling & Documents**: Smart Calendar, RAG Search, Doc Processing, Transcription
  - **Business & AI**: Travel Planning, Expense Tracking, Research Assistant, Translation
- Tapping any feature card triggers Demo Processing Modal

### 2. Calendar View
- Today's Schedule with time slots (09:00 AM - 03:00 PM)
- 4 scheduled events with colored accent borders
- Auto-Optimize button (triggers demo modal)

### 3. Drive Files
- Google Drive storage stats with progress bar (4.2 TB / 10 TB)
- Folder/file grid: Financials, Legal Docs, Marketing, Board Decks, Q3_Report.pdf, Notes.docx
- Tapping items triggers demo modal

### 4. Active Agents
- Terminal-style log view (monospace, black background)
- 8 agent activity entries with timestamps and sources
- Green "SUCCESS" highlight for completed negotiations
- Blinking cursor at bottom

### 5. Demo Processing Modal
- Animated AI orb image
- Step-by-step processing simulation (4 steps)
- Success checkmark + "Task Complete" message
- Close button and Done button

### 6. Theme Engine
- Dark/Light mode toggle (default: Dark)
- 5 accent color options via color picker dots
- Theme applied globally via React Context

## API Endpoints
- `GET /api/` - Health check
- `GET /api/dashboard` - Dashboard data (negotiations + features)
- `GET /api/calendar` - Calendar events
- `GET /api/drive` - Drive items + storage stats
- `GET /api/agents` - Agent activity logs
- `POST /api/demo` - Demo simulation

## Tech Stack
- Frontend: Expo SDK 54, expo-router, lucide-react-native, react-native-svg
- Backend: FastAPI, Pydantic, Motor (MongoDB driver)
- Icons: lucide-react-native
