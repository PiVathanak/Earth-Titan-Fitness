import {
  HolidayType,
  MembershipPlan,
  MembershipStatus,
  PrismaClient,
  UserRole,
} from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const PRESET_AMENITIES = [
  { icon: 'fitness_center', label: 'Powerlifting Pods' },
  { icon: 'sports_gymnastics', label: 'Olympic Platforms' },
  { icon: 'ac_unit', label: 'Cold Plunge & Sauna' },
  { icon: 'sprint', label: 'Turf Sprint Track' },
  { icon: 'weight', label: 'Free Weights up to 150lbs' },
  { icon: 'precision_manufacturing', label: 'Hammer Strength Circuit' },
  { icon: 'chair', label: 'Recovery Lounge' },
  { icon: 'sports_mma', label: 'Combat Sparring Ring' },
  { icon: 'hardware', label: 'Strongman Log & Stones' },
  { icon: 'shower', label: 'Hydrotherapy Suite' },
  { icon: 'qr_code_scanner', label: 'Keyless Access' },
  { icon: 'security', label: '24/7 CCTV & Guard' },
  { icon: 'bolt', label: 'Hi-Velocity Functional Rig' },
];

const BRANCH_SEED = [
  {
    id: 1,
    name: 'BKK1 Titanium Flagship',
    address: 'No. 108, Street 51 (Pasteur), Sangkat Boeung Keng Kang 1, Khan Boeung Keng Kang, Phnom Penh',
    image: 'branch1-1.png',
    badge: 'HQ Node 01',
    openingTime: '05:00',
    closingTime: '23:00',
    weekendOpeningTime: '06:00',
    weekendClosingTime: '21:00',
    is24Hours: false,
    amenityLabels: [
      'Powerlifting Pods',
      'Olympic Platforms',
      'Cold Plunge & Sauna',
      'Turf Sprint Track',
    ],
    holidays: [
      {
        date: '2026-04-14',
        name: 'Khmer New Year (Day 1)',
        type: HolidayType.closed,
      },
      {
        date: '2026-11-23',
        name: 'Water Festival (Bon Om Touk)',
        type: HolidayType.adjusted,
        openingTime: '08:00',
        closingTime: '16:00',
      },
    ],
  },
  {
    id: 2,
    name: 'Toul Kork Heavy Athletics',
    address: 'No. 454, Street 315, Sangkat Boeung Kak 1, Khan Toul Kork, Phnom Penh',
    image: 'branch1-2.png',
    badge: 'Branch 02',
    openingTime: '06:00',
    closingTime: '22:00',
    weekendOpeningTime: '06:00',
    weekendClosingTime: '22:00',
    is24Hours: false,
    amenityLabels: [
      'Free Weights up to 150lbs',
      'Hammer Strength Circuit',
      'Recovery Lounge',
    ],
    holidays: [
      {
        date: '2026-04-14',
        name: 'Khmer New Year (Day 1)',
        type: HolidayType.adjusted,
        openingTime: '10:00',
        closingTime: '16:00',
      },
      {
        date: '2026-10-10',
        name: 'Pchum Ben Festival (Day 1)',
        type: HolidayType.adjusted,
        openingTime: '08:00',
        closingTime: '18:00',
      },
    ],
  },
  {
    id: 3,
    name: 'Chroy Changvar Powerhouse',
    address: 'No. 780, National Road 6A, Sangkat Chroy Changvar, Khan Chroy Changvar, Phnom Penh',
    image: 'branch1-3.png',
    badge: 'Branch 03',
    openingTime: '05:00',
    closingTime: '23:00',
    weekendOpeningTime: '07:00',
    weekendClosingTime: '20:00',
    is24Hours: false,
    amenityLabels: [
      'Combat Sparring Ring',
      'Strongman Log & Stones',
      'Hydrotherapy Suite',
    ],
    holidays: [
      {
        date: '2026-04-14',
        name: 'Khmer New Year (Day 1)',
        type: HolidayType.closed,
      },
      {
        date: '2026-10-10',
        name: 'Pchum Ben Festival (Day 1)',
        type: HolidayType.closed,
      },
      {
        date: '2026-11-09',
        name: 'Independence Day',
        type: HolidayType.closed,
      },
    ],
  },
  {
    id: 4,
    name: 'Koh Pich Metro Core',
    address: 'No. 89, Sopheak Mongkul Blvd, Koh Pich, Sangkat Tonle Bassac, Khan Chamkarmon, Phnom Penh',
    image: 'branch1-4.png',
    badge: 'Autonomous 04',
    openingTime: '00:00',
    closingTime: '23:59',
    weekendOpeningTime: '00:00',
    weekendClosingTime: '23:59',
    is24Hours: true,
    amenityLabels: [
      'Keyless Access',
      '24/7 CCTV & Guard',
      'Hi-Velocity Functional Rig',
    ],
    holidays: [
      {
        date: '2026-04-14',
        name: 'Khmer New Year (Day 1)',
        type: HolidayType.regular,
      },
    ],
  },
];

const USER_SEED = [
  {
    id: 1,
    name: 'Sokha Chan',
    email: 's.chan@titanathletics.io',
    passwordHash: 'titan123',
    role: UserRole.customer,
    branchId: 1,
  },
  {
    id: 2,
    name: 'Dara Meas',
    email: 'd.meas@heavyiron.org',
    passwordHash: 'titan123',
    role: UserRole.customer,
    branchId: 2,
  },
  {
    id: 3,
    name: 'Piseth Vann',
    email: 'p.vann@titanathletics.io',
    passwordHash: 'titan123',
    role: UserRole.customer,
    branchId: 3,
  },
  {
    id: 4,
    name: 'Sreymom Keo',
    email: 's.keo@ironvault.org',
    passwordHash: 'titan123',
    role: UserRole.customer,
    branchId: 4,
  },
  {
    id: 5,
    name: 'Visal Heng',
    email: 'v.heng@ironstrength.com',
    passwordHash: 'titan123',
    role: UserRole.customer,
    branchId: 1,
  },
  {
    id: 6,
    name: 'Bopha Lim',
    email: 'b.lim@apexfitness.org',
    passwordHash: 'titan123',
    role: UserRole.customer,
    branchId: 2,
  },
  {
    id: 7,
    name: 'Rithy Sok',
    email: 'staff@titanathletics.io',
    passwordHash: 'staff123',
    role: UserRole.employee,
    branchId: 1,
  },
  {
    id: 8,
    name: 'Sovann Phan',
    email: 'command@titanathletics.io',
    passwordHash: 'admin123',
    role: UserRole.admin,
    branchId: 1,
  },
];

const EMPLOYEE_SEED = [
  { id: 1, name: 'Rithy Sok', role: 'staff', branchId: 1, userId: 7, createdById: 8 },
  { id: 2, name: 'Channary Kim', role: 'staff', branchId: 2, createdById: 8 },
  { id: 3, name: 'Vannak Pich', role: 'staff', branchId: 3, createdById: 8 },
  { id: 4, name: 'Nita Chhim', role: 'staff', branchId: 4, createdById: 8 },
];

const MEMBERSHIP_SEED = [
  {
    id: 1,
    userId: 1,
    membershipCode: 'ETF-89241',
    plan: MembershipPlan.TITAN_PRO_BLACK,
    registrationDate: '2026-01-15',
    expirationDate: '2027-01-15',
    status: MembershipStatus.active,
  },
  {
    id: 2,
    userId: 2,
    membershipCode: 'ETF-91044',
    plan: MembershipPlan.TITAN_STANDARD_IRON,
    registrationDate: '2026-06-15',
    expirationDate: '2026-12-15',
    status: MembershipStatus.active,
  },
  {
    id: 3,
    userId: 3,
    membershipCode: 'ETF-73412',
    plan: MembershipPlan.TITAN_MONTH_TO_MONTH,
    registrationDate: '2025-09-01',
    expirationDate: '2025-10-01',
    status: MembershipStatus.expired,
  },
  {
    id: 4,
    userId: 4,
    membershipCode: 'ETF-80192',
    plan: MembershipPlan.TITAN_PRO_BLACK,
    registrationDate: '2026-03-14',
    expirationDate: '2027-03-14',
    status: MembershipStatus.active,
  },
  {
    id: 5,
    userId: 5,
    membershipCode: 'ETF-55012',
    plan: MembershipPlan.TITAN_STANDARD_IRON,
    registrationDate: '2026-06-05',
    expirationDate: '2026-12-05',
    status: MembershipStatus.active,
  },
  {
    id: 6,
    userId: 6,
    membershipCode: 'ETF-10499',
    plan: MembershipPlan.TITAN_MONTH_TO_MONTH,
    registrationDate: '2026-03-01',
    expirationDate: '2026-04-01',
    status: MembershipStatus.expired,
  },
];

function toUtcDate(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

async function main() {
  // Hash seeded user passwords with Argon2id before opening the DB transaction
  const hashedUsers = await Promise.all(
    USER_SEED.map(async (u) => ({
      ...u,
      passwordHash: await argon2.hash(u.passwordHash),
    })),
  );

  await prisma.$transaction(async (tx) => {
    // Clear dependent tables first so re-seeding is completely idempotent
    await tx.membership.deleteMany();
    await tx.employee.deleteMany();
    await tx.user.deleteMany();
    await tx.branchAmenity.deleteMany();
    await tx.holidaySchedule.deleteMany();
    await tx.gymBranch.deleteMany();
    await tx.amenity.deleteMany();

    // 1. Seed reusable Amenity catalog
    const amenityIdByLabel = new Map<string, number>();
    for (const item of PRESET_AMENITIES) {
      const created = await tx.amenity.create({ data: item });
      amenityIdByLabel.set(created.label, created.id);
    }

    // 2. Seed GymBranches + 1:N HolidaySchedules + N:N BranchAmenities
    for (const branch of BRANCH_SEED) {
      const { amenityLabels, holidays, ...branchFields } = branch;
      await tx.gymBranch.create({
        data: {
          ...branchFields,
          holidaySchedules: {
            create: holidays.map((h) => ({
              date: toUtcDate(h.date),
              name: h.name,
              type: h.type,
              openingTime: 'openingTime' in h ? h.openingTime : null,
              closingTime: 'closingTime' in h ? h.closingTime : null,
            })),
          },
          branchAmenities: {
            create: amenityLabels.map((label) => ({
              amenityId: amenityIdByLabel.get(label)!,
            })),
          },
        },
      });
    }

    // 3. Seed Users (linked 1:N to home/assigned GymBranch, passwords hashed with argon2)
    for (const user of hashedUsers) {
      await tx.user.create({ data: user });
    }

    // Link seeded branches to Admin #8 (Sovann Phan) as owner/creator
    await tx.gymBranch.updateMany({ data: { createdById: 8 } });

    // 4. Seed Employees (linked 1:N to assigned GymBranch, 1:0..1 to User account, owned by Admin #8)
    for (const employee of EMPLOYEE_SEED) {
      await tx.employee.create({ data: employee });
    }

    // 5. Seed Memberships (owned 1:0..1 by customer User, issued by Admin #8)
    for (const membership of MEMBERSHIP_SEED) {
      await tx.membership.create({
        data: {
          ...membership,
          createdById: 8,
          registrationDate: toUtcDate(membership.registrationDate),
          expirationDate: toUtcDate(membership.expirationDate),
        },
      });
    }

    // Sync PostgreSQL sequences past our explicit IDs so subsequent POST inserts never collide
    await tx.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('gym_branches', 'id'), COALESCE((SELECT MAX(id) FROM gym_branches), 1));`,
    );
    await tx.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1));`,
    );
    await tx.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('memberships', 'id'), COALESCE((SELECT MAX(id) FROM memberships), 1));`,
    );
    await tx.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('holiday_schedules', 'id'), COALESCE((SELECT MAX(id) FROM holiday_schedules), 1));`,
    );
    await tx.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('amenities', 'id'), COALESCE((SELECT MAX(id) FROM amenities), 1));`,
    );
    await tx.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('employees', 'id'), COALESCE((SELECT MAX(id) FROM employees), 1));`,
    );
  });

  console.log(
    'Seeded 13 amenities, 4 gym branches, 4 employees, 8 users, and 6 memberships into PostgreSQL.',
  );
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
