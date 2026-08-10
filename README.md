# AI Secretary v9.0

A privacy-first AI secretary mobile app built with Expo (React Native) and FastAPI. All AI processing runs locally via Ollama — zero cloud dependency, zero cost.

## Features
- **Local AI** (Qwen 2.5 via Ollama): Translation, Research, Email Drafts, Summarization, RAG Search
- **Calendar CRUD**: Create/Read/Update/Delete events (MongoDB)
- **Drive/Files**: Upload, manage, delete documents (MongoDB + base64)
- **Email Connectors**: SMTP/IMAP — Gmail, Outlook, Yahoo, Custom. Inbox reader + compose & send
- **JWT Authentication**: Register/Login with bcrypt, 7-day tokens
- **Security**: Rate limiting, Fernet-encrypted email passwords, 64-char JWT secret
- **Theme Engine**: Dark/Light mode + 5 accent colors
- **Google Play Compliant**: Privacy policy, account deletion, permissions declared

## Tech Stack
| Layer | Tech |
|-------|------|
| Frontend | Expo SDK 54, expo-router, React Native, lucide-react-native |
| Backend | FastAPI, Motor (MongoDB async), Pydantic |
| Database | MongoDB |
| AI | Ollama + Qwen 2.5 1.5B (local, offline) |
| Auth | bcrypt + PyJWT |
| Encryption | Fernet (cryptography) |
| Email | smtplib + imaplib (SMTP/IMAP) |

## Setup (Self-Hosted)
```bash
# Backend
cd backend
pip install -r requirements.txt
uvicorn server:app --host 0.0.0.0 --port 8001

# AI (optional — app works without it)
ollama serve
ollama pull qwen2.5:1.5b

# Frontend
cd frontend
yarn install
npx expo start
```

## Default Credentials
- Email: admin@secretary.ai
- Password: admin123

## API Endpoints (29 total)
All protected endpoints require `Authorization: Bearer <token>` header.

**Public:** `GET /api/`, `GET /api/ai/status`, `GET /api/connectors/presets`, `POST /api/auth/login`, `POST /api/auth/register`

**Auth:** `GET /api/auth/me`, `DELETE /api/auth/account`

**Calendar:** `GET/POST /api/calendar/events`, `PUT/DELETE /api/calendar/events/{id}`

**Drive:** `GET /api/drive/files`, `POST /api/drive/upload`, `DELETE /api/drive/files/{id}`

**AI:** `POST /api/ai/translate`, `/ai/research`, `/ai/email-draft`, `/ai/summarize`, `/ai/rag-search`

**Email:** `GET/POST/DELETE /api/connectors`, `POST /api/connectors/{id}/test`, `GET /api/email/inbox/{id}`, `POST /api/email/send`

## Privacy
All data stored locally in MongoDB. Passwords hashed (bcrypt) or encrypted (Fernet). No third-party analytics, tracking, or cloud APIs. See in-app Privacy Policy for details.
