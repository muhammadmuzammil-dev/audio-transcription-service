# 🎙️ Audio Transcription Service

A production-ready REST API that accepts audio file uploads, stores them in S3, and transcribes them asynchronously via OpenAI Whisper — all powered by a BullMQ job queue.

---

## Architecture Overview

```
Client
  │
  ▼
Express API (src/index.ts + src/app.ts)
  │
  ├── POST /api/v1/audio/upload
  │     ├── Validates file (type, size)
  │     ├── Uploads to S3 (StorageService)
  │     ├── Creates AudioFile + Transcription records (Prisma/PostgreSQL)
  │     └── Enqueues job → BullMQ Queue (Redis)
  │
  └── GET /api/v1/transcriptions/:id
        └── Reads result from PostgreSQL
              (status: PENDING | PROCESSING | COMPLETED | FAILED)

BullMQ Worker (src/workers/transcription.worker.ts)
  │
  ├── Picks up job from Redis queue
  ├── Downloads audio buffer from S3
  ├── Sends to OpenAI Whisper API
  └── Saves transcript (text + segments) to PostgreSQL
```

---

## Project Structure

```
src/
├── config/          # App, DB, Redis configuration
├── controllers/     # Request handlers (thin layer)
├── services/        # Business logic (AudioFile, Transcription, Storage, Whisper)
├── queues/          # BullMQ queue definition and job enqueue helpers
├── workers/         # BullMQ worker (runs as separate process)
├── middleware/       # Upload, rate limiting, error handling
├── routes/          # Express route definitions
├── types/           # Shared TypeScript interfaces
└── utils/           # Logger, API response helpers
```

---

## Key Design Decisions

### 1. Queue-Based Async Processing (BullMQ + Redis)
Transcription is CPU-bound and depends on an external API (Whisper). Processing it inside the HTTP request cycle would time out and block other requests. Instead:
- Upload API responds immediately with `202 Accepted`
- A BullMQ job is pushed to Redis
- A separate worker process picks it up independently

This makes the API always responsive and lets workers scale horizontally.

### 2. S3 for Audio Storage, PostgreSQL for Metadata & Transcripts
- Audio files live in S3 — cheap, durable, and not on the server filesystem
- Only the `storageKey` and `storageUrl` are saved to the DB
- Transcripts (text + JSON segments) are stored in PostgreSQL, linked to the audio record
- Structured storage makes search, filtering, and analytics straightforward

### 3. Retry with Exponential Backoff
BullMQ handles retries natively:
- 3 attempts with exponential backoff (5s → 10s → 20s)
- On final failure: `status = FAILED`, `errorMessage` saved to DB
- Manual retry available via `POST /api/v1/transcriptions/:id/retry`
- Dead-lettered jobs remain in Redis for inspection

### 4. Single-Responsibility Architecture
Each layer has one job:
- **Controller** — parse request, call service, send response
- **Service** — business logic only (no HTTP, no queue knowledge)
- **Queue** — job definition and enqueue logic
- **Worker** — consume jobs, orchestrate services

### 5. Idempotent Job IDs
Jobs use `transcriptionId` as their BullMQ job ID — prevents duplicate jobs if the same upload is submitted twice.

---

## API Reference

### Upload Audio
```
POST /api/v1/audio/upload
Content-Type: multipart/form-data
Body: audio (file)

Response 202:
{
  "audioFileId": "uuid",
  "transcriptionId": "uuid",
  "status": "PENDING"
}
```

### Check Status (lightweight)
```
GET /api/v1/transcriptions/:id/status

Response 200:
{
  "transcriptionId": "uuid",
  "status": "PROCESSING",
  "startedAt": "...",
  "retryCount": 0
}
```

### Get Full Transcript
```
GET /api/v1/transcriptions/:id

Response 200 (when COMPLETED):
{
  "text": "Hello world...",
  "language": "en",
  "segments": [{ "start": 0.0, "end": 2.5, "text": "Hello world" }],
  "audioFile": { "originalName": "...", "durationSecs": 12.4 }
}
```

### Retry Failed Transcription
```
POST /api/v1/transcriptions/:id/retry

Response 200:
{ "status": "PENDING", "message": "Transcription has been queued for retry." }
```

### List All
```
GET /api/v1/transcriptions?page=1&limit=20
```

### Health Check
```
GET /health
```

---

## Setup & Running

### Prerequisites
- Node.js 20+
- PostgreSQL
- Redis
- AWS S3 bucket
- OpenAI API key

### Steps

```bash
# 1. Install dependencies
npm install

# 2. Copy env file and fill in values
cp .env.example .env

# 3. Run database migrations
npx prisma migrate dev

# 4. Start API server
npm run dev

# 5. Start worker (separate terminal)
npm run worker
```

### With Docker Compose

```bash
docker-compose up
# Then run migrations:
docker-compose exec api npx prisma migrate dev
```

---

## Environment Variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_HOST` / `REDIS_PORT` | Redis connection |
| `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | AWS credentials |
| `AWS_S3_BUCKET` | S3 bucket name |
| `OPENAI_API_KEY` | OpenAI API key for Whisper |
| `MAX_FILE_SIZE_MB` | Max upload size (default: 100) |
| `TRANSCRIPTION_QUEUE_CONCURRENCY` | Worker concurrency (default: 3) |
| `MAX_RETRY_ATTEMPTS` | Job retry attempts (default: 3) |

---

## Supported Audio Formats
`audio/mpeg`, `audio/wav`, `audio/mp4`, `audio/webm`, `audio/ogg`, `video/mp4`
