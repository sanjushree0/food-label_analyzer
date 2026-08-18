# AI-Powered Food Label Reader — Backend (Review-1)

Node.js + Express backend for the **AI-Powered Food Label Reader and Personalized Nutrition Assistant** final-year project.

The backend handles authentication, image uploads, communication with the existing FastAPI + PaddleOCR microservice, and scan history persistence in MongoDB.

## Architecture

```
React Native (frontend — built by teammate)
        │  HTTPS / JSON
        ▼
Node.js + Express Backend  ◄── you are here
        │
        ├──► MongoDB (Mongoose) — users + scan history
        │
        └──► FastAPI OCR Microservice (HTTP via Axios)
                    │
                    └──► PaddleOCR + OpenCV (built by teammate)
```

- The backend NEVER runs OCR itself. All OCR communication is isolated in `src/services/ocrService.js`.
- The design is modular so future phases (ML analysis, recommendation engine, AI chatbot, nutrition models) can be added as new services/controllers/routes without restructuring.

## Folder Structure

```
backend/
├── src/
│   ├── config/          # env loading/validation + MongoDB connection
│   │   ├── env.js
│   │   └── db.js
│   ├── controllers/     # request handlers (no business logic in routes)
│   │   ├── authController.js
│   │   └── scanController.js
│   ├── middleware/      # auth guard, multer upload, error handling
│   │   ├── auth.js
│   │   ├── upload.js
│   │   └── errorHandler.js
│   ├── models/          # Mongoose schemas
│   │   ├── User.js
│   │   └── ScanHistory.js
│   ├── routes/          # route definitions only
│   │   ├── index.js
│   │   ├── authRoutes.js
│   │   └── scanRoutes.js
│   ├── services/        # external integrations
│   │   └── ocrService.js
│   ├── utils/           # JWT, error class, response helpers
│   │   ├── jwt.js
│   │   ├── ApiError.js
│   │   ├── apiResponse.js
│   │   └── asyncHandler.js
│   ├── uploads/         # locally saved images (served at /uploads)
│   └── server.js        # app entry point
├── package.json
├── .env.example
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js 18+ (LTS recommended)
- MongoDB running locally or a MongoDB Atlas URI
- The OCR microservice running (default: `http://localhost:8000`)

## Installation

```bash
cd backend
npm install
cp .env.example .env
# edit .env with your values
```

## Environment Variables

| Variable | Description | Example |
|---|---|---|
| `PORT` | Backend port | `5000` |
| `NODE_ENV` | `development` / `production` | `development` |
| `BASE_URL` | Public URL of this backend, used to build `imageURL` | `http://localhost:5000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/food_label_reader` |
| `JWT_SECRET` | Secret used to sign JWTs (use a long random string) | — |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `OCR_SERVICE_URL` | Base URL of the FastAPI OCR service | `http://localhost:8000` |
| `OCR_TIMEOUT_MS` | Axios timeout for OCR calls | `60000` |
| `CORS_ORIGIN` | Allowed origins (comma-separated) or `*` | `*` |

## Running the Backend

```bash
# development (auto-restart with nodemon)
npm run dev

# production
npm start
```

The server boots only after MongoDB connects. It fails fast if `MONGODB_URI` or `JWT_SECRET` are missing.

## API Endpoints

Base URL: `http://localhost:5000/api/v1`

### Health

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/health` | No | Backend health check |
| GET | `/scan/ocr/health` | Yes | Proxies OCR microservice health |

### Auth

| Method | Endpoint | Auth | Body |
|---|---|---|---|
| POST | `/auth/register` | No | `{ "name", "email", "password" }` |
| POST | `/auth/login` | No | `{ "email", "password" }` |
| GET | `/auth/me` | Yes | — |

Both register and login return `{ token, user }`. Send the token on protected routes as:

```
Authorization: Bearer <token>
```

### Scan

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/scan/upload` | Yes | Upload a food label image (multipart field: `image`) |
| GET | `/scan/history?page=1&limit=10` | Yes | Paginated scan history for the current user |
| GET | `/scan/:id` | Yes | Get one scan (owner only) |
| DELETE | `/scan/:id` | Yes | Delete one scan (owner only) |

Uploaded images are served statically at `GET /uploads/<filename>`.

### Upload Response Shape

```json
{
  "success": true,
  "message": "Image scanned successfully.",
  "data": {
    "scanId": "…",
    "imageURL": "http://localhost:5000/uploads/scan-….jpg",
    "scannedAt": "…",
    "ocr": {
      "raw_text": "…",
      "clean_text": "…",
      "average_confidence": 0.94,
      "lines": [],
      "processing_time": 1.23
    }
  }
}
```

## Testing with Postman

1. **Register** — `POST http://localhost:5000/api/v1/auth/register` with JSON body `{ "name": "Test", "email": "test@example.com", "password": "secret123" }`. Copy `data.token` from the response.
2. **Login** — `POST /api/v1/auth/login` with `{ "email", "password" }` (returns a fresh token).
3. **Set auth** — In Postman, open the request's **Authorization** tab → type **Bearer Token** → paste the token.
4. **Upload a scan** — `POST /api/v1/scan/upload` → Body → **form-data** → add key `image`, set type to **File**, choose a food label photo. Send.
5. **History** — `GET /api/v1/scan/history` with the same Bearer token.
6. **View the image** — open the returned `imageURL` in a browser.

Common errors:
- `401` — missing/expired/invalid token
- `400` — missing image, wrong field name, unsupported type, file > 10 MB
- `503` — OCR microservice not running

## Error Format

All errors use a consistent envelope:

```json
{ "success": false, "message": "…", "details": ["…"] }
```

## Future Phases (NOT implemented in Review-1)

Recommendation engine, ML/NLP analysis, AI chatbot, food/ingredient/nutrition models, and product comparison will be added as new `services/`, `controllers/`, and `routes/` modules — the current structure requires no changes to support them.
