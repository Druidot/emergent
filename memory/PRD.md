# AI Secretary v9.0 - Product Requirements Document

## Overview
Full-stack Expo React Native AI secretary dashboard — local AI (Qwen 2.5), JWT authentication, SMTP/IMAP email connectors, calendar CRUD, file management. Fully independent of third-party cloud APIs. Google Play compliant.

## Security
- **JWT Authentication**: Register/Login with bcrypt hashed passwords (cost factor 12), 7-day token expiry, 64-char cryptographic secret
- **Rate Limiting**: 10 req/min AI, 10 req/min auth, 60 req/min general — returns proper 429 status
- **Encrypted Storage**: Email connector passwords encrypted with Fernet (key persisted in .env)
- **Protected Routes**: All data endpoints require Bearer token (17 checks verified)
- **Account Deletion**: DELETE /api/auth/account permanently removes user + all associated data
- **Input Validation**: Length limits on all text inputs (title: 200 chars, content: 10000 chars)
- **Error Logging**: All errors logged via console.error for debugging

## Features
1. **Auth**: Login/Register with secretary bird logo, JWT tokens in AsyncStorage, auto-redirect, logout
2. **Command Center**: AI status indicator, 12 feature cards (3 sections), live negotiations, theme engine (Dark/Light + 5 colors)
3. **AI (Qwen 2.5 Local)**: Translation (10 languages), Research, Email Draft, Summarize, RAG Search — gracefully degrades when offline
4. **Calendar CRUD**: MongoDB-backed Create/Read/Update/Delete with time/title/description forms
5. **Drive/Files**: Upload (document picker → base64 → MongoDB), list with sizes, delete, storage stats
6. **Email Connectors (SMTP/IMAP)**: Gmail/Outlook/Yahoo/Custom presets, add/test/delete, inbox reader (IMAP), compose & send (SMTP)
7. **Active Agents**: Terminal-style activity log with timestamps
8. **Privacy Policy**: In-app screen accessible from login, covers all Google Play requirements
9. **Account Deletion**: Users can permanently delete account and all data (Google Play requirement)

## Credentials
- Demo: admin@secretary.ai / admin123

## API (29 endpoints)
- Auth: POST /auth/register, /auth/login, GET /auth/me, DELETE /auth/account
- Dashboard: GET /dashboard, /agents
- Calendar: POST/GET/PUT/DELETE /calendar/events
- Drive: POST /drive/upload, GET /drive/files, DELETE /drive/files/{id}
- AI: GET /ai/status, POST /ai/translate, /ai/research, /ai/email-draft, /ai/summarize, /ai/rag-search
- Connectors: GET /connectors/presets, GET/POST/DELETE /connectors, POST /connectors/{id}/test
- Email: POST /email/send, GET /email/inbox/{id}

## Google Play Compliance
- ✅ Privacy Policy (in-app + login screen link)
- ✅ Account Deletion (backend + frontend)
- ✅ Android permissions declared (INTERNET, CAMERA, STORAGE)
- ✅ iOS usage descriptions (camera, photos, microphone)
- ✅ No ads, no tracking, no third-party analytics
- ✅ Data stored locally with encryption
- ✅ App name: "AI Secretary", versionCode: 1

## Tech
- Frontend: Expo SDK 54, expo-router, lucide-react-native, AsyncStorage
- Backend: FastAPI, MongoDB (Motor), Ollama/Qwen 2.5 (optional), bcrypt, PyJWT, Fernet, httpx
