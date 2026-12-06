# Earth-Titan Fitness — Backend API (M2 + M3: NestJS + Prisma + Argon2 + JWT)

REST API for **Earth-Titan Fitness**, built with **NestJS 12**, **Prisma 6**, **PostgreSQL 16**, **Argon2id**, and **JWT Bearer Authentication**.

- **ERD:** [`../doc/erd.md`](../doc/erd.md) (5 related entities + `BranchAmenity` join table covering `1:0..1`, `1:N`, and `N:N` relationships)
- **API Contract:** [`../doc/api-contract.md`](../doc/api-contract.md)
- **Prisma Schema:** [`prisma/schema.prisma`](./prisma/schema.prisma)
- **Database Seed:** [`prisma/seed.ts`](./prisma/seed.ts)
- **REST Client Tests:** [`request.http`](./request.http)

---

## How to Start the Database, Migrate, Seed, and Run the API

### Prerequisites
- **Node.js** `>= 22.18` (or `>= 24`)
- **Docker Desktop** running (provides the PostgreSQL 16 database container)

### 1. Start the PostgreSQL Database
From the **repository root** (`D:\Internet-Programming-Project`):

```sh
docker compose up -d db
```

This starts `postgres:16-alpine` (`earth-titan-db`) on `localhost:5432` with persistent volume `postgres_data`.

### 2. Install Dependencies & Configure Environment
Move into the `api/` folder and ensure `.env` exists (already matches `.env.example`):

```sh
cd api
npm install
```

`api/.env`:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/earth_titan?schema=public"
PORT=3000
JWT_SECRET="earth-titan-super-secret-jwt-key-2026"
JWT_EXPIRES_IN="7d"
```

### 3. Run Prisma Migrations
Apply the database schema (`gym_branches`, `users`, `memberships`, `holiday_schedules`, `amenities`, `branch_amenities`) and generate Prisma Client:

```sh
npx prisma migrate dev
```

### 4. Seed Realistic Data
Populate PostgreSQL with the 13 gym amenities, 4 Earth-Titan gym branches (with regular & holiday schedules), 8 users (customers, employee, admin), and 6 memberships:

```sh
npx prisma db seed
```

### 5. Run the NestJS API
Start the API in watch mode on `http://localhost:3000`:

```sh
npm run start:dev
```

> **Alternative — Run Everything via Docker Compose:**
> From the project root, `docker compose up --build -V` starts PostgreSQL (`db`), renews `node_modules` volumes, runs `npx prisma migrate deploy` + NestJS (`backend` on `:3000`), and serves the Vue app (`frontend` on `:5173`). To seed inside Docker once running: `docker compose exec backend npx prisma db seed`.

---

## Database Transactions (`prisma.$transaction`)

Transactions are used wherever two or more writes must succeed or fail together:
1. **`POST /auth/register` (`AuthService.register`):** Hashes the password with Argon2id, creates the `customer` `User`, and issues their starter `ETF-XXXXX` `Membership` atomically in one transaction.
2. **`POST /branches` & `PATCH /branches/:id` (`BranchesService`):** Upserting `Amenity` rows and creating/replacing `GymBranch` + `HolidaySchedule` (`1:N`) + `BranchAmenity` (`N:N`) rows execute in one transaction.
3. **`POST /memberships/register` (`MembershipsService.registerCustomerWithMembership`):** Creating the customer `User` and their linked `Membership` executes in one transaction so a duplicate `membershipCode` rolls back the user creation cleanly without leaving an orphan user.
4. **`DELETE /users/:id` (`UsersService.remove`):** Deleting a user's linked `Membership` and `User` record executes in one transaction.
5. **`prisma/seed.ts`:** Clearing and seeding all linked tables (with Argon2-hashed passwords and ownership foreign keys) + syncing PostgreSQL sequences runs inside a single transaction.

---

## Seeded Test Accounts (for M3 JWT Login)

| Role       | Email                         | Password   | Gym ID (`customer` only) |
| ---------- | ----------------------------- | ---------- | ------------------------ |
| `admin`    | `command@titanathletics.io`   | `admin123` | —                        |
| `employee` | `staff@titanathletics.io`     | `staff123` | —                        |
| `customer` | `s.chan@titanathletics.io`    | `titan123` | `ETF-89241`              |

---

## Useful Commands (`api/`)

```sh
npm run db:migrate    # Run `prisma migrate dev`
npm run db:seed       # Run `prisma db seed`
npm run db:studio     # Open Prisma Studio GUI in browser
npm run lint          # Type-aware lint check (oxlint)
npm run build         # Compile NestJS production bundle
npm test              # Run Vitest unit tests
```
