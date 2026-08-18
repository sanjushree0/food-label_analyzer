# Backend Progress — Review-1

Project: **AI-Powered Food Label Reader and Personalized Nutrition Assistant**
Scope: Backend only (Node.js + Express). Frontend and OCR microservice are owned by teammates and were not touched.

## Status: Review-1 Complete ✔

## What Was Implemented

### 1. Project Foundation
- MVC folder structure under `src/` (config, controllers, middleware, models, routes, services, utils, uploads)
- `package.json` with latest stable deps: express, mongoose, jsonwebtoken, bcryptjs, multer, axios, form-data, cors, dotenv, nodemon
- `.env.example` documenting every environment variable
- `.gitignore` (node_modules, .env, uploaded images)
- Centralized env loading + fail-fast validation (`config/env.js`)
- MongoDB connection with reconnect/error logging (`config/db.js`)
- Graceful shutdown on SIGINT/SIGTERM

### 2. Authentication
- **User model** — name, email (unique, validated), password (hashed with bcryptjs pre-save hook, `select: false`), timestamps
- **JWT utilities** — token generation + verification (`utils/jwt.js`)
- **Auth middleware** — `protect` guard reading `Authorization: Bearer <token>`, loads the user onto `req.user`
- **Auth controller** — `register`, `login` (identical error message for wrong email/password to prevent user enumeration), `getMe`
- **Auth routes** — `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`

### 3. Image Upload
- **Multer middleware** — disk storage into `src/uploads/`, unique collision-safe filenames, image-only MIME filter (jpeg/png/webp/bmp), 10 MB limit
- Uploads served statically at `GET /uploads/<filename>`
- `imageURL` built from `BASE_URL` env var

### 4. OCR Integration (isolated in `services/ocrService.js`)
- Axios client targeting the FastAPI service (`OCR_SERVICE_URL`)
- `extractTextFromImage()` — streams the saved file as multipart `file` field to `POST /api/v1/upload`, parses `raw_text`, `clean_text`, `average_confidence`, `lines`, `processing_time`
- `checkOcrHealth()` — wraps `GET /api/v1/health`
- Robust failure handling: connection refused → 503, timeout → 503, upstream errors → 502 with message

### 5. Scan History
- **ScanHistory model** — userId (ref User), imageURL, extractedText, averageConfidence, scannedAt; compound index `{userId, scannedAt}` for fast history queries
- **Scan controller** — upload+scan+persist, paginated history, get-by-id, delete (all owner-scoped)
- **Scan routes** — all protected by JWT

### 6. Error Handling & API Standards
- `ApiError` class + `asyncHandler` wrapper — no unhandled promise rejections
- Global error handler translating Multer, Mongoose validation, cast, and duplicate-key errors into clean 4xx responses
- Consistent envelope on every response: `{ success, message, data | details }`
- 404 handler for unknown routes
- CORS configurable via env

## API Surface

| Method | Route | Auth |
|---|---|---|
| GET | `/api/v1/health` | — |
| POST | `/api/v1/auth/register` | — |
| POST | `/api/v1/auth/login` | — |
| GET | `/api/v1/auth/me` | JWT |
| POST | `/api/v1/scan/upload` | JWT |
| GET | `/api/v1/scan/history` | JWT |
| GET | `/api/v1/scan/:id` | JWT |
| DELETE | `/api/v1/scan/:id` | JWT |
| GET | `/api/v1/scan/ocr/health` | JWT |

## Deliberately NOT Implemented (future phases)
- Recommendation engine, ML/NLP processing, AI chatbot
- Food / Ingredient / Nutrition models, comparison module

The architecture supports adding these as new services + controllers + routes with zero restructuring.

## How Teammates Integrate
- **Frontend (React Native):** call the endpoints above; store the JWT from register/login and send it as a Bearer token; upload images as multipart field `image`.
- **OCR service:** no changes needed — the backend consumes the existing `GET /api/v1/health` and `POST /api/v1/upload` endpoints over HTTP.
