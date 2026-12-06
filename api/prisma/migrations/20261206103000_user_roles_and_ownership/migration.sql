-- AlterTable: add default role + timestamps on users
ALTER TABLE "users"
  ALTER COLUMN "role" SET DEFAULT 'customer',
  ADD COLUMN "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable: add ownership / creator foreign key on gym_branches
ALTER TABLE "gym_branches"
  ADD COLUMN "created_by_id" INTEGER;

-- AlterTable: add ownership / creator foreign key on memberships
ALTER TABLE "memberships"
  ADD COLUMN "created_by_id" INTEGER;

-- AlterTable: add account ownership + creator foreign keys on employees
ALTER TABLE "employees"
  ADD COLUMN "user_id" INTEGER,
  ADD COLUMN "created_by_id" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "employees_user_id_key" ON "employees"("user_id");

-- AddForeignKey
ALTER TABLE "gym_branches"
  ADD CONSTRAINT "gym_branches_created_by_id_fkey"
  FOREIGN KEY ("created_by_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memberships"
  ADD CONSTRAINT "memberships_created_by_id_fkey"
  FOREIGN KEY ("created_by_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employees"
  ADD CONSTRAINT "employees_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employees"
  ADD CONSTRAINT "employees_created_by_id_fkey"
  FOREIGN KEY ("created_by_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
