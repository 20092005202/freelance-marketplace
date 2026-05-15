# FreelanceHub - Freelance Marketplace Platform

Full-stack freelance marketplace built with **Next.js**, **FastAPI**, **PostgreSQL**, and **Redis**.

## Features

| Feature | Status |
|---|---|
| Freelancer profiles | ✅ |
| Portfolio / Gig system | ✅ |
| Order placement | ✅ |
| Real-time chat (WebSocket) | ✅ |
| Escrow / Stripe payments | ✅ |
| Reviews & ratings | ✅ |
| File sharing | ✅ |
| Admin moderation | ✅ |
| Notification system | ✅ |
| Docker cloud deploy | ✅ |

## Tech Stack

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS, Zustand
- **Backend**: FastAPI, SQLAlchemy (async), Alembic
- **Database**: PostgreSQL 16
- **Cache/Queue**: Redis 7
- **Payments**: Stripe (escrow model)
- **Deployment**: Docker Compose + Nginx

## Project Structure

```
freelance-marketplace/
├── frontend/          # Next.js app
│   ├── app/           # Pages (App Router)
│   ├── components/    # Reusable components
│   ├── lib/           # API client
│   └── store/         # Zustand state
├── backend/           # FastAPI app
│   ├── routers/       # Route handlers
│   ├── models.py      # SQLAlchemy models
│   ├── auth.py        # JWT authentication
│   └── main.py        # App entry point
├── nginx/             # Reverse proxy config
├── docker-compose.yml
└── deploy.sh          # One-click deploy
```

## Quick Start (Local)

```bash
# 1. Clone and setup
cp .env.example .env
# Edit .env with your values

# 2. Start everything
docker-compose up -d

# 3. Open browser
# Frontend: http://localhost:3000
# API Docs: http://localhost:8000/api/docs
```

## Deploy to VPS (Ubuntu)

```bash
# Upload files to your server
scp -r freelance-marketplace/ user@your-server:~/

# SSH into server
ssh user@your-server
cd freelance-marketplace

# Edit environment variables
nano .env

# Run deploy
chmod +x deploy.sh
./deploy.sh
```

## Deploy to Render / Railway

### Backend (FastAPI)
- Service type: Web Service
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
- Add environment variables from `.env.example`

### Frontend (Next.js)
- Service type: Web Service
- Build command: `npm ci && npm run build`
- Start command: `npm start`
- Add: `NEXT_PUBLIC_API_URL=https://your-backend.onrender.com`

### Database
- Add a PostgreSQL service, copy the connection URL to `DATABASE_URL`

## Environment Variables

```env
POSTGRES_DB=freelance
POSTGRES_USER=admin
POSTGRES_PASSWORD=strong_password
REDIS_PASSWORD=redis_password
SECRET_KEY=jwt_secret_64_chars
STRIPE_SECRET_KEY=sk_live_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
NEXT_PUBLIC_API_URL=https://yourdomain.com
FRONTEND_URL=https://yourdomain.com
```

## API Endpoints

| Route | Description |
|---|---|
| `POST /api/auth/register` | Register user |
| `POST /api/auth/login` | Login |
| `GET /api/gigs` | List gigs (search, filter) |
| `POST /api/gigs` | Create gig (freelancer only) |
| `POST /api/orders` | Place order |
| `GET /api/orders/{id}` | Order details |
| `WS /api/chat/ws/{order_id}/{user_id}` | Real-time chat |
| `POST /api/payments/create-intent` | Stripe payment |
| `POST /api/payments/release/{id}` | Release escrow |
| `POST /api/reviews` | Leave review |
| `GET /api/admin/stats` | Admin dashboard |

Full docs at `/api/docs` (Swagger UI)

## Payment Flow (Escrow)

1. Client places order → creates Stripe PaymentIntent
2. Client pays → money held in escrow
3. Freelancer delivers work
4. Client approves → payment released to freelancer (minus 10% platform fee)
5. Disputed orders resolved by admin

## Creating Admin User

```sql
-- Connect to PostgreSQL and run:
UPDATE users SET role = 'admin' WHERE email = 'your@email.com';
```
