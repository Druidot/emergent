# AI Secretary v9.0 - Product Requirements Document

## Overview
Full-stack Expo React Native mobile app — an AI-powered secretary dashboard with local AI (Qwen 2.5 via Ollama), calendar CRUD, file management, and Google OAuth configuration. Fully independent of third-party cloud APIs.

## Architecture
- **Frontend**: Expo Router (React Native) with tab navigation
- **Backend**: FastAPI + MongoDB + Ollama (local LLM)
- **AI Engine**: Qwen 2.5 1.5B running locally via Ollama (no cloud dependency)
- **Database**: MongoDB for calendar events, drive files, settings
- **File Storage**: MongoDB with base64 encoding

## Features

### 1. Command Center (Dashboard)
- Theme Engine: Dark/Light mode + 5 accent colors
- AI Status Indicator: Shows Qwen 2.5 online/offline status
- Live Negotiations status pills
- 12 Feature Cards (3 sections × 4 cards) — tap opens AI Modal or demo
- AI-powered features: Translation, Research, Email Drafts, Doc Summarization, RAG Search

### 2. Calendar View (CRUD)
- MongoDB-backed calendar events
- Add new events (time, title, description)
- Edit existing events inline
- Delete events with confirmation
- Auto-seeded with 4 sample events

### 3. Drive Files (Upload + Manage)
- File upload via document picker (base64 encoding)
- Storage stats with progress bar
- Delete files
- Uploaded text files enable RAG search
- Auto-seeded with 6 sample items

### 4. Active Agents
- Terminal-style activity log (monospace, black terminal)
- 8 agent log entries with timestamps

### 5. AI Features (Local Qwen 2.5)
- **Translation**: 10 target languages, real-time AI translation
- **Research Assistant**: AI-powered research summaries
- **Email Manager**: AI-generated email drafts
- **Doc Processing**: AI text summarization
- **RAG Search**: Search uploaded documents with AI context

### 6. Email Connectors (SMTP/IMAP)
- Add any email account: Gmail, Outlook/Hotmail, Yahoo, or custom SMTP/IMAP
- Provider presets auto-fill server settings
- Encrypted password storage (Fernet encryption)
- SMTP connection testing on save
- Send emails via connected accounts
- Read inbox via IMAP
- Supports App Passwords for Gmail/Yahoo

## API Endpoints
- Dashboard: `GET /api/dashboard`, `GET /api/agents`
- Calendar CRUD: `POST/GET/PUT/DELETE /api/calendar/events`
- Drive: `POST /api/drive/upload`, `GET /api/drive/files`, `DELETE /api/drive/files/{id}`
- AI: `GET /api/ai/status`, `POST /api/ai/translate`, `POST /api/ai/research`, `POST /api/ai/email-draft`, `POST /api/ai/summarize`, `POST /api/ai/rag-search`
- Settings: `POST/GET/DELETE /api/settings/google`

## Tech Stack
- Frontend: Expo SDK 54, expo-router, lucide-react-native, expo-document-picker, expo-clipboard
- Backend: FastAPI, Motor (MongoDB), httpx, Pydantic
- AI: Ollama + Qwen 2.5 1.5B (local, no cloud API needed)
