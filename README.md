# FinWise – AI-Powered Personal Financial Advisor

## Stack
- **Frontend**: Next.js 15 + Tailwind CSS + Shadcn UI
- **Backend**: NestJS + Prisma ORM
- **AI**: OpenAI GPT-4o-mini + LangChain
- **Database**: PostgreSQL

## Setup

### 1. Database
```bash
# Start PostgreSQL and create database
createdb finwise
```

### 2. Backend
```bash
cd backend
cp .env.example .env   # fill in DATABASE_URL and OPENAI_API_KEY
npm install
npx prisma migrate dev --name init
npx prisma generate
npm run start:dev      # runs on http://localhost:3001
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev            # runs on http://localhost:3000
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login |
| GET | /api/users/me | Get profile |
| PATCH | /api/users/me | Update income/goals |
| GET | /api/transactions | List transactions |
| POST | /api/transactions | Add transaction |
| DELETE | /api/transactions/:id | Delete transaction |
| GET | /api/transactions/summary | Monthly summary |
| GET | /api/advisor/advice | Get AI analysis |
| POST | /api/advisor/chat | Chat with AI advisor |

## Environment Variables

### backend/.env
```
DATABASE_URL="postgresql://postgres:password@localhost:5432/finwise"
JWT_SECRET="your-secret-key"
OPENAI_API_KEY="sk-..."
PORT=3001
```

### frontend/.env.local
```
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```
