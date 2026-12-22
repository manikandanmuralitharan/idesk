# Local Setup & Run Guide (`iDesk`)

## 1. Prerequisites
- **Node.js** 22+ (or 24 LTS) & **npm** 10+
- **MySQL** 8.0+ running locally

## 2. Database Setup (MySQL)
Create the databases and user using `infrastructure/mysql/setup.sql`:
```bash
mysql -u root -p < infrastructure/mysql/setup.sql
```

## 3. Environment File
Copy `.env.example` to `.env` in the root folder:
```bash
cp .env.example .env
```
Make sure `DATABASE_URL` matches your MySQL credentials:
```env
DATABASE_URL="mysql://service_tracker:change-this-password@localhost:3306/service_request_tracker"
```

## 4. Install, Migrate & Seed
```bash
npm install
npm run build --workspace=@idesk/shared
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

## 5. Run the App
Open two terminals (or use VS Code **Run and Debug → Full Stack (API + Web)**):
```bash
# Terminal 1 — Backend API (http://localhost:4000/api/v1)
npm run dev:api

# Terminal 2 — Frontend Web (http://localhost:5173)
npm run dev:web
```

- **App URL**: http://localhost:5173
- **Swagger API Docs**: http://localhost:4000/api/docs

## 6. Demo Accounts
| Role | Email | Password |
|---|---|---|
| Admin | `admin@example.com` | `Admin@12345` |
| Support Agent | `support@example.com` | `Support@12345` |
| Employee | `employee@example.com` | `Employee@12345` |

## 7. Run Tests
```bash
npm test
npm run test:e2e
```
