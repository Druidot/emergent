# AI Secretary v9.0 - Product Requirements Document

## Overview
Full-stack Expo React Native AI secretary dashboard — local AI (Qwen 2.5), JWT authentication, SMTP/IMAP email connectors, calendar CRUD, file management. Fully independent of third-party cloud APIs.

## Security
- **JWT Authentication**: Register/Login with bcrypt hashed passwords, 7-day token expiry
- **Rate Limiting**: 10 req/min AI endpoints, 10 req/min auth, 60 req/min general
- **Encrypted Storage**: Email connector passwords encrypted with Fernet (key persisted in .env)
- **Protected Routes**: All data endpoints require Bearer token

## Features
1. **Auth**: Login/Register screens, JWT tokens stored in AsyncStorage, auto-redirect
2. **Command Center**: AI status, feature cards (12), live negotiations, theme engine (Dark/Light + 5 colors)
3. **AI (Qwen 2.5 Local)**: Translation (10 languages), Research, Email Draft, Summarize, RAG Search
4. **Calendar CRUD**: MongoDB-backed Create/Read/Update/Delete with forms
5. **Drive/Files**: Upload (document picker → base64 → MongoDB), list, delete, storage stats
6. **Email Connectors (SMTP/IMAP)**: Gmail/Outlook/Yahoo/Custom presets, add/test/delete, **inbox reader** (IMAP fetch with message list + detail view), **compose & send** (SMTP with To/Subject/Body form)
7. **Active Agents**: Terminal-style log

## Credentials
- Demo: admin@secretary.ai / admin123

## API (28 endpoints)
- Auth: POST /auth/register, /auth/login, GET /auth/me
- Dashboard: GET /dashboard, /agents
- Calendar: POST/GET/PUT/DELETE /calendar/events
- Drive: POST /drive/upload, GET /drive/files, DELETE /drive/files/{id}
- AI: GET /ai/status, POST /ai/translate, /ai/research, /ai/email-draft, /ai/summarize, /ai/rag-search
- Connectors: GET /connectors/presets, GET/POST/DELETE /connectors, POST /connectors/{id}/test
- Email: POST /email/send, GET /email/inbox/{id}

## Tech
- Frontend: Expo SDK 54, expo-router, lucide-react-native, AsyncStorage
- Backend: FastAPI, MongoDB, Ollama/Qwen 2.5, bcrypt, PyJWT, Fernet
