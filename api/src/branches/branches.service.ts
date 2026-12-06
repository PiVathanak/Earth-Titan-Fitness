import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { isPrismaError } from '../prisma/prisma-errors.js';
import type { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBranchDto } from './dto/create-branch.dto.js';
import { UpdateBranchDto } from './dto/update-branch.dto.js';
import type {
  Amenity,
  GymBranch,
  HolidayEntry,
} from './entities/branch.entity.js';

const BRANCH_INCLUDE = {
  branchAmenities: {
    include: { amenity: true },
    orderBy: { amenityId: 'asc' },
  },
  holidaySchedules: {
    orderBy: { date: 'asc' },
  },
} satisfies Prisma.GymBranchInclude;

type BranchWithRelations = Prisma.GymBranchGetPayload<{
  include: typeof BRANCH_INCLUDE;
}>;

function toUtcDate(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function toBranchOutput(row: BranchWithRelations): GymBranch {
  return {
    id: row.id,
    name: row.name,
    address: row.address,
    image: row.image,
    badge: row.badge,
    openingTime: row.openingTime,
    closingTime: row.closingTime,
    weekendOpeningTime: row.weekendOpeningTime,
    weekendClosingTime: row.weekendClosingTime,
    is24Hours: row.is24Hours,
    createdById: row.createdById,
    amenities: row.branchAmenities.map((item) => ({
      icon: item.amenity.icon,
      label: item.amenity.label,
    })),
    holidaySchedule: row.holidaySchedules.map((h) => ({
      date: toIsoDate(h.date),
      name: h.name,
      type: h.type,
      ...(h.openingTime ? { openingTime: h.openingTime } : {}),
      ...(h.closingTime ? { closingTime: h.closingTime } : {}),
    })),
  };
}

@Injectable()
export class BranchesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query?: string): Promise<GymBranch[]> {
    const q = query?.trim();
    const rows = await this.prisma.gymBranch.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { address: { contains: q, mode: 'insensitive' } },
            ],
          }
        : undefined,
      include: BRANCH_INCLUDE,
      orderBy: { id: 'asc' },
    });

    return rows.map(toBranchOutput);
  }

  async findOne(id: number): Promise<GymBranch> {
    const row = await this.prisma.gymBranch.findUnique({
      where: { id },
      include: BRANCH_INCLUDE,
    });
    if (!row) {
      throw new NotFoundException(`Branch #${id} was not found.`);
    }
    return toBranchOutput(row);
  }

  async create(
    dto: CreateBranchDto,
    currentUser: AuthenticatedUser,
  ): Promise<GymBranch> {
    if (currentUser.role !== 'admin') {
      throw new ForbiddenException('Only administrators can create branches.');
    }

    const name = dto.name.trim();
    const holidays = dto.holidaySchedule ?? [];
    const amenities = this.dedupeAmenities(dto.amenities ?? []);

    this.validateOperatingHours(
      dto.is24Hours,
      dto.openingTime,
      dto.closingTime,
      dto.weekendOpeningTime,
      dto.weekendClosingTime,
      holidays,
    );

    try {
      // Transaction: upserting amenities + creating the branch, holiday rows, and join rows together
      const created = await this.prisma.$transaction(async (tx) => {
        const amenityIds = await this.upsertAmenityIds(tx, amenities);

        return tx.gymBranch.create({
          data: {
            name,
            address: dto.address.trim(),
            image: dto.image?.trim() || 'branch1-1.png',
            badge: dto.badge?.trim() || 'Branch',
            openingTime: dto.openingTime,
            closingTime: dto.closingTime,
            weekendOpeningTime: dto.weekendOpeningTime,
            weekendClosingTime: dto.weekendClosingTime,
            is24Hours: dto.is24Hours,
            createdById: currentUser.id,
            holidaySchedules: {
              create: holidays.map((h) => ({
                date: toUtcDate(h.date),
                name: h.name.trim(),
                type: h.type,
                openingTime:
                  h.type === 'adjusted' ? (h.openingTime ?? null) : null,
                closingTime:
                  h.type === 'adjusted' ? (h.closingTime ?? null) : null,
              })),
            },
            branchAmenities: {
              create: amenityIds.map((amenityId) => ({ amenityId })),
            },
          },
          include: BRANCH_INCLUDE,
        });
      });

      return toBranchOutput(created);
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException(`A branch named "${name}" already exists.`);
      }
      throw error;
    }
  }

  async update(
    id: number,
    dto: UpdateBranchDto,
    currentUser: AuthenticatedUser,
  ): Promise<GymBranch> {
    try {
      // Transaction: updating branch fields + replacing N:N amenities and 1:N holiday schedules atomically
      const updated = await this.prisma.$transaction(async (tx) => {
        const existingRow = await tx.gymBranch.findUnique({
          where: { id },
          include: BRANCH_INCLUDE,
        });
        if (!existingRow) {
          throw new NotFoundException(`Branch #${id} was not found.`);
        }
        if (
          currentUser.role !== 'admin' &&
          existingRow.createdById !== currentUser.id
        ) {
          throw new ForbiddenException(
            'You do not have permission to update this branch.',
          );
        }

        const existing = toBranchOutput(existingRow);
        const mergedIs24Hours = dto.is24Hours ?? existing.is24Hours;
        const mergedOpening = dto.openingTime ?? existing.openingTime;
        const mergedClosing = dto.closingTime ?? existing.closingTime;
        const mergedWeekendOpen =
          dto.weekendOpeningTime ?? existing.weekendOpeningTime;
        const mergedWeekendClose =
          dto.weekendClosingTime ?? existing.weekendClosingTime;
        const mergedHolidays = dto.holidaySchedule ?? existing.holidaySchedule;

        this.validateOperatingHours(
          mergedIs24Hours,
          mergedOpening,
          mergedClosing,
          mergedWeekendOpen,
          mergedWeekendClose,
          mergedHolidays,
        );

        if (dto.amenities !== undefined) {
          const deduped = this.dedupeAmenities(dto.amenities);
          const amenityIds = await this.upsertAmenityIds(tx, deduped);
          await tx.branchAmenity.deleteMany({ where: { branchId: id } });
          if (amenityIds.length > 0) {
            await tx.branchAmenity.createMany({
              data: amenityIds.map((amenityId) => ({
                branchId: id,
                amenityId,
              })),
            });
          }
        }

        if (dto.holidaySchedule !== undefined) {
          await tx.holidaySchedule.deleteMany({ where: { branchId: id } });
          if (dto.holidaySchedule.length > 0) {
            await tx.holidaySchedule.createMany({
              data: dto.holidaySchedule.map((h) => ({
                branchId: id,
                date: toUtcDate(h.date),
                name: h.name.trim(),
                type: h.type,
                openingTime:
                  h.type === 'adjusted' ? (h.openingTime ?? null) : null,
                closingTime:
                  h.type === 'adjusted' ? (h.closingTime ?? null) : null,
              })),
            });
          }
        }

        return tx.gymBranch.update({
          where: { id },
          data: {
            ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
            ...(dto.address !== undefined
              ? { address: dto.address.trim() }
              : {}),
            ...(dto.image !== undefined ? { image: dto.image.trim() } : {}),
            ...(dto.badge !== undefined ? { badge: dto.badge.trim() } : {}),
            openingTime: mergedOpening,
            closingTime: mergedClosing,
            weekendOpeningTime: mergedWeekendOpen,
            weekendClosingTime: mergedWeekendClose,
            is24Hours: mergedIs24Hours,
          },
          include: BRANCH_INCLUDE,
        });
      });

      return toBranchOutput(updated);
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException(
          `A branch named "${dto.name?.trim()}" already exists.`,
        );
      }
      throw error;
    }
  }

  async remove(id: number, currentUser: AuthenticatedUser): Promise<void> {
    const existing = await this.prisma.gymBranch.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Branch #${id} was not found.`);
    }
    if (
      currentUser.role !== 'admin' &&
      existing.createdById !== currentUser.id
    ) {
      throw new ForbiddenException(
        'You do not have permission to delete this branch.',
      );
    }
    await this.prisma.gymBranch.delete({ where: { id } });
  }

  private dedupeAmenities(items: Amenity[]): Amenity[] {
    const map = new Map<string, Amenity>();
    for (const item of items) {
      const label = item.label.trim();
      map.set(label.toLowerCase(), { icon: item.icon.trim(), label });
    }
    return Array.from(map.values());
  }

  private async upsertAmenityIds(
    tx: Prisma.TransactionClient,
    amenities: Amenity[],
  ): Promise<number[]> {
    const ids: number[] = [];
    for (const amenity of amenities) {
      const saved = await tx.amenity.upsert({
        where: { label: amenity.label },
        update: { icon: amenity.icon },
        create: { icon: amenity.icon, label: amenity.label },
      });
      ids.push(saved.id);
    }
    return ids;
  }

  private validateOperatingHours(
    is24Hours: boolean,
    openingTime: string,
    closingTime: string,
    weekendOpeningTime: string,
    weekendClosingTime: string,
    holidaySchedule: HolidayEntry[],
  ): void {
    if (!is24Hours) {
      if (closingTime <= openingTime) {
        throw new BadRequestException(
          'closingTime must be after openingTime unless is24Hours is true.',
        );
      }
      if (weekendClosingTime <= weekendOpeningTime) {
        throw new BadRequestException(
          'weekendClosingTime must be after weekendOpeningTime unless is24Hours is true.',
        );
      }
    }

    for (const holiday of holidaySchedule) {
      if (holiday.type === 'adjusted') {
        if (!holiday.openingTime || !holiday.closingTime) {
          throw new BadRequestException(
            `Adjusted holiday "${holiday.name}" requires both openingTime and closingTime.`,
          );
        }
        if (holiday.closingTime <= holiday.openingTime) {
          throw new BadRequestException(
            `Adjusted holiday "${holiday.name}" must have closingTime after openingTime.`,
          );
        }
      }
    }
  }
}
