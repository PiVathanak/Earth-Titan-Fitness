-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('customer', 'employee', 'admin');

-- CreateEnum
CREATE TYPE "MembershipPlan" AS ENUM ('Titan Month-to-Month', 'Titan Standard Iron', 'Titan Pro Black');

-- CreateEnum
CREATE TYPE "MembershipStatus" AS ENUM ('active', 'expired');

-- CreateEnum
CREATE TYPE "HolidayType" AS ENUM ('regular', 'adjusted', 'closed');

-- CreateTable
CREATE TABLE "gym_branches" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "address" VARCHAR(160) NOT NULL,
    "image" VARCHAR(255) NOT NULL DEFAULT 'branch1-1.png',
    "badge" VARCHAR(30) NOT NULL DEFAULT 'Branch',
    "opening_time" VARCHAR(5) NOT NULL,
    "closing_time" VARCHAR(5) NOT NULL,
    "weekend_opening_time" VARCHAR(5) NOT NULL,
    "weekend_closing_time" VARCHAR(5) NOT NULL,
    "is_24_hours" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "gym_branches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "email" VARCHAR(120) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "role" "UserRole" NOT NULL,
    "branch_id" INTEGER,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "memberships" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "membership_code" VARCHAR(9) NOT NULL,
    "plan" "MembershipPlan" NOT NULL,
    "registration_date" DATE NOT NULL,
    "expiration_date" DATE NOT NULL,
    "status" "MembershipStatus" NOT NULL,

    CONSTRAINT "memberships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "holiday_schedules" (
    "id" SERIAL NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "type" "HolidayType" NOT NULL,
    "opening_time" VARCHAR(5),
    "closing_time" VARCHAR(5),

    CONSTRAINT "holiday_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "amenities" (
    "id" SERIAL NOT NULL,
    "icon" VARCHAR(40) NOT NULL,
    "label" VARCHAR(50) NOT NULL,

    CONSTRAINT "amenities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branch_amenities" (
    "branch_id" INTEGER NOT NULL,
    "amenity_id" INTEGER NOT NULL,

    CONSTRAINT "branch_amenities_pkey" PRIMARY KEY ("branch_id","amenity_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "gym_branches_name_key" ON "gym_branches"("name");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "memberships_user_id_key" ON "memberships"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "memberships_membership_code_key" ON "memberships"("membership_code");

-- CreateIndex
CREATE UNIQUE INDEX "amenities_label_key" ON "amenities"("label");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "gym_branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "holiday_schedules" ADD CONSTRAINT "holiday_schedules_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "gym_branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_amenities" ADD CONSTRAINT "branch_amenities_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "gym_branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_amenities" ADD CONSTRAINT "branch_amenities_amenity_id_fkey" FOREIGN KEY ("amenity_id") REFERENCES "amenities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

