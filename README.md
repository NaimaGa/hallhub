# HallHub

![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-20.19+-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express-4.x-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5.x-646CFF?style=for-the-badge&logo=vite&logoColor=white)

A full-stack **MERN** venue booking platform for hotels and banquet halls in Hargeisa.

Customers browse approved hotels and halls, request bookings, and track visits. Hotel owners list venues after admin approval, then manage halls, media, and booking requests. Admins verify hotels and review platform reports.

---

## Table of contents

- [Team](#team)
- [Features](#features)
- [Tech stack](#tech-stack)
- [User roles](#user-roles)
- [Core flows](#core-flows)
- [Project structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Local setup](#local-setup)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [Frontend routes](#frontend-routes)
- [API overview](#api-overview)
- [Booking statuses](#booking-statuses)
- [Vercel deployment](#vercel-deployment)
- [License](#license)

---

## Team

| No. | Full name | Role |
|-----|-----------|------|
| 1 | Naima Muse Ahmed | Backend and integration *(Group leader)* |
| 2 | Abdicasiis Mohamed Ibraahim | Frontend |
| 3 | Naima Abdulkarim Mohamed | Frontend |
| 4 | Rahma Mokhtar | Frontend |
| 5 | Sahal Khaliif Mohamed | UI/UX design |
| 6 | Abdiqani Abdulahi Hassan | Documentation |

### Role summary

**Frontend**  
Abdicasiis Mohamed Ibraahim, Rahma Mokhtar, and Naima Abdulkarim Mohamed. Public website, customer portal, owner portal, and admin interface.

**UI/UX design**  
Sahal Khaliif Mohamed. Layout, visual design, and user experience.

**Backend and integration**  
Naima Muse Ahmed (group leader). API, database, authentication, and frontend–backend integration.

**Documentation**  
Abdiqani Abdulahi Hassan. Project documentation and written reports.

---

## Features

### Public website

- Home, services, about, and contact pages
- Search hotels and halls by name, city, capacity, and price
- Hotel pages with listed halls
- Hall details with photo gallery and optional owner video
- Booking form that guests can fill before creating an account

### Customer

- Register / log in as a customer
- Submit booking requests
- View bookings and visit appointments
- Download a booking invoice after deposit confirmation
- Manage profile

### Hotel owner

- Register with hotel details (creates a pending hotel application)
- Wait for admin approval before opening the owner dashboard
- Edit hotel profile
- Create, update, and delete halls
- Upload up to 5 hall images and 1 hall video
- Accept, reject, confirm, or cancel bookings
- Schedule customer visits
- View owner reports

### Admin

- Review pending hotel applications
- Approve, reject, or set hotels back to pending
- Browse all hotels, halls, and platform reports
- View operations, revenue, and performance reports

---

## Tech stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite, React Router, Axios |
| Backend | Node.js 20.19+, Express |
| Database | MongoDB + Mongoose |
| Auth | JWT + bcrypt |
| Uploads | Multer (local development), Vercel Blob (persistent deployment media) |
| Charts | Recharts |

---

## User roles

| Role | Who it is | Access |
|------|-----------|--------|
| `customer` | Person booking a hall | Customer dashboard |
| `hotel_owner` | Hotel / hall owner | Owner dashboard after hotel approval |
| `admin` | Platform administrator | Admin dashboard |

Public signup supports `customer` and `hotel_owner`. An admin can be created with `npm run seed:admin` in `backend`.

---

## Core flows

### Hotel owner approval

1. Owner signs up and submits hotel details.
2. Backend creates a `User` plus a `Hotel` with `verificationStatus: pending`.
3. Owner sees a waiting screen and cannot use the dashboard yet.
4. Admin approves the hotel in **Hotel Approvals**.
5. Owner refreshes (or the page auto-checks) and enters the dashboard.

### Guest booking

1. Guest fills event date, guests, and notes on the hall page.
2. Submit saves a booking draft and redirects to **signup**.
3. After customer signup (or login), the booking is submitted automatically.
4. Customer lands on **My Bookings**.

Logout returns to the homepage.

---

## Vercel deployment

The root `vercel.json` defines two Vercel Services in one project: `backend` (Express) and `frontend` (Vite). The public `/api/(.*)` rewrite routes requests to the backend without changing the `/api` path; all other paths route to the frontend. The browser calls the API on the same domain, so no service binding is needed. Keep the Vercel project's **Root Directory** at the repository root and leave `VITE_API_URL` empty.

### Services to prepare

1. Create a MongoDB Atlas database and a database user with access only to the HallHub database. Configure Atlas Network Access so Vercel Functions can reach the cluster. Vercel egress addresses can vary; if you use Atlas's `0.0.0.0/0` rule, use a unique strong database password and database-user permissions limited to this database.
2. Import `NaimaGa/hallhub` into Vercel as a **multi-service project** and deploy from the repository root. Do not import only the frontend or backend service, or set the project root to `frontend` or `backend`.
3. In the Vercel project, create a **public** Blob store for avatars, hall images, and hall videos. The app displays these media publicly, and a store's access mode cannot be changed after creation. Connect the store to Production, Preview, and Development if needed. Keep the project on Vercel Hobby; do not enable paid usage or upgrade to a paid plan. Blob is available on all Vercel plans. Hobby currently includes 1 GB/month storage, 10,000 simple operations, 2,000 advanced operations, and 10 GB transfer. Monitor usage in Vercel and stop uploads if an allowance is reached. Vercel states Hobby users are not charged for additional Blob usage, but Blob access is paused after a limit is exceeded until the next eligible period. See [Vercel Blob pricing](https://vercel.com/docs/vercel-blob/usage-and-pricing).
4. Use the store's default OIDC connection. Vercel supplies `BLOB_STORE_ID`, `VERCEL_OIDC_TOKEN`, and `BLOB_WEBHOOK_PUBLIC_KEY`; do not create or expose a long-lived `BLOB_READ_WRITE_TOKEN`.

### Vercel environment variables

Add these in **Project Settings → Environment Variables** for each environment where you deploy (Production and Preview as applicable):

| Variable | Value |
|---|---|
| `MONGODB_URI` | Atlas connection string, e.g. `mongodb+srv://<db-user>:<db-password>@<cluster>/<database>?retryWrites=true&w=majority` |
| `JWT_SECRET` | A unique random secret; generate locally with `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `VITE_MEDIA_UPLOAD_MODE` | `blob` (build-time frontend setting required for persistent uploads) |

Vercel adds the following Blob variables when you connect the store. Confirm they
are present in the project environments; do not manually copy or expose the
short-lived OIDC token:

| Variable | Purpose |
|---|---|
| `BLOB_STORE_ID` | Identifies the connected store |
| `VERCEL_OIDC_TOKEN` | Short-lived Vercel-managed Blob credential |
| `BLOB_WEBHOOK_PUBLIC_KEY` | Verifies Blob upload callbacks |

Optional:

| Variable | Value |
|---|---|
| `CLIENT_URL` | Full origin for a custom frontend domain, e.g. `https://hallhub.example.com`; Vercel deployment URLs are allowed automatically |
| `CLIENT_URLS` | Comma-separated additional trusted frontend origins if the frontend is hosted separately |
| `VITE_API_URL` | Leave unset or empty for this single-domain deployment; set a backend base URL only if you intentionally host the API separately |

Do not set `PORT` on Vercel. Vercel supplies runtime environment values such as `VERCEL_URL` automatically. Do not set `BLOB_READ_WRITE_TOKEN`; this app uses short-lived presigned uploads with OIDC.

### First admin account

Admin credentials are not seeded automatically by serverless requests. Create an uncommitted `backend/.env` with `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and optionally `ADMIN_NAME` / `ADMIN_PHONE`, then run:

```powershell
npm --prefix backend run seed:admin
```

Use a unique strong admin password. Keep `backend/.env` local; never add secrets to Git or to the frontend's `VITE_` variables.

For local development with Blob, connect the Development environment and run `vercel env pull backend/.env`; otherwise leave `VITE_MEDIA_UPLOAD_MODE` empty to use local disk uploads. After deployment, visit `https://<your-vercel-domain>/api/health` and confirm it returns `{"status":"ok","database":"connected"}`. Then verify signup/login, authenticated API routes, and uploading an avatar plus hall image/video. If Blob uploads fail, confirm the store is connected to the project and `VITE_MEDIA_UPLOAD_MODE=blob` was present during the latest build.

---

## Project structure

```text
Venue-Booking-Management-System/
├── backend/
│   ├── config/                 # MongoDB connection
│   ├── controllers/            # Auth, hotels, halls, bookings, reports
│   ├── middleware/             # JWT auth + hall media uploads
│   ├── models/                 # User, Hotel, Hall, Booking
│   ├── routes/                 # API routers
│   ├── uploads/halls/          # Uploaded hall images and videos
│   ├── railway.json            # Railway backend config
│   ├── seedAdmin.js            # Create / promote admin user
│   ├── server.js
│   └── .env.example
├── frontend/
│   ├── public/                 # Static assets
│   ├── src/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── pages/
│   │   │   ├── public website/
│   │   │   ├── customer/
│   │   │   ├── owner/
│   │   │   └── admin/
│   │   └── utils/
│   ├── railway.json            # Railway frontend config
│   └── .env.example
└── README.md
