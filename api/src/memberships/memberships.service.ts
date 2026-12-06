import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import {
  MembershipPlan as PrismaMembershipPlan,
  type Membership as PrismaMembership,
  type User as PrismaUser,
} from '@prisma/client';
import * as argon2 from 'argon2';
import { isPrismaError } from '../prisma/prisma-errors.js';
import type { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateMembershipDto } from './dto/create-membership.dto.js';
import { RegisterMemberDto } from './dto/register-member.dto.js';
import { UpdateMembershipDto } from './dto/update-membership.dto.js';
import type {
  Membership,
  MembershipPlan,
  MembershipStatus,
  MembershipWithUser,
} from './entities/membership.entity.js';

export interface MembershipQuery {
  expand?: string;
  userId?: string;
  membershipCode?: string;
  status?: MembershipStatus;
  page?: string;
  limit?: string;
}

const PLAN_TO_PRISMA: Record<MembershipPlan, PrismaMembershipPlan> = {
  'Titan Month-to-Month': PrismaMembershipPlan.TITAN_MONTH_TO_MONTH,
  'Titan Standard Iron': PrismaMembershipPlan.TITAN_STANDARD_IRON,
  'Titan Pro Black': PrismaMembershipPlan.TITAN_PRO_BLACK,
};

const PRISMA_TO_PLAN: Record<PrismaMembershipPlan, MembershipPlan> = {
  [PrismaMembershipPlan.TITAN_MONTH_TO_MONTH]: 'Titan Month-to-Month',
  [PrismaMembershipPlan.TITAN_STANDARD_IRON]: 'Titan Standard Iron',
  [PrismaMembershipPlan.TITAN_PRO_BLACK]: 'Titan Pro Black',
};

function toUtcDate(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function todayIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function toMembershipOutput(
  row: PrismaMembership & { user?: PrismaUser | null },
  expandUser = false,
): MembershipWithUser {
  const base: Membership = {
    id: row.id,
    userId: row.userId,
    createdById: row.createdById,
    membershipCode: row.membershipCode,
    plan: PRISMA_TO_PLAN[row.plan],
    registrationDate: toIsoDate(row.registrationDate),
    expirationDate: toIsoDate(row.expirationDate),
    status: row.status,
  };

  if (expandUser && row.user) {
    return {
      ...base,
      user: {
        id: row.user.id,
        name: row.user.name,
        email: row.user.email,
        role: row.user.role,
        branchId: row.user.branchId,
      },
    };
  }

  return base;
}

@Injectable()
export class MembershipsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    query: MembershipQuery = {},
    currentUser: AuthenticatedUser,
  ): Promise<MembershipWithUser[]> {
    let parsedUserId: number | undefined;
    if (query.userId !== undefined && query.userId !== '') {
      parsedUserId = Number(query.userId);
      if (!Number.isInteger(parsedUserId) || parsedUserId < 1) {
        throw new BadRequestException(
          'userId query must be a positive integer.',
        );
      }
    }

    const code =
      query.membershipCode !== undefined && query.membershipCode.trim() !== ''
        ? query.membershipCode.trim().toUpperCase()
        : undefined;

    if (currentUser.role === 'customer') {
      if (parsedUserId !== undefined && parsedUserId !== currentUser.id) {
        throw new ForbiddenException(
          'Customers can only view their own membership.',
        );
      }
      if (code !== undefined) {
        throw new ForbiddenException(
          'Only staff and administrators can look up memberships by code.',
        );
      }
      parsedUserId = currentUser.id;
    }

    let skip: number | undefined;
    let take: number | undefined;
    if (query.page !== undefined || query.limit !== undefined) {
      const page = Math.max(1, Number(query.page ?? 1));
      const limit = Math.max(1, Number(query.limit ?? 10));
      if (!Number.isInteger(page) || !Number.isInteger(limit)) {
        throw new BadRequestException(
          '_page and _limit must be positive integers.',
        );
      }
      skip = (page - 1) * limit;
      take = limit;
    }

    const expandUser = query.expand === 'user';
    const rows = await this.prisma.membership.findMany({
      where: {
        ...(parsedUserId !== undefined ? { userId: parsedUserId } : {}),
        ...(code !== undefined ? { membershipCode: code } : {}),
        ...(query.status ? { status: query.status } : {}),
      },
      include: expandUser ? { user: true } : undefined,
      orderBy: { id: 'asc' },
      ...(skip !== undefined ? { skip } : {}),
      ...(take !== undefined ? { take } : {}),
    });

    return rows.map((row) => toMembershipOutput(row, expandUser));
  }

  async findOne(
    id: number,
    expand: string | undefined,
    currentUser: AuthenticatedUser,
  ): Promise<MembershipWithUser> {
    const expandUser = expand === 'user';
    const row = await this.prisma.membership.findUnique({
      where: { id },
      include: expandUser ? { user: true } : undefined,
    });
    if (!row) {
      throw new NotFoundException(`Membership #${id} was not found.`);
    }
    if (currentUser.role === 'customer' && row.userId !== currentUser.id) {
      throw new ForbiddenException('You can only access your own membership.');
    }
    return toMembershipOutput(row, expandUser);
  }

  async create(
    dto: CreateMembershipDto,
    currentUser: AuthenticatedUser,
  ): Promise<Membership> {
    if (currentUser.role !== 'admin') {
      throw new ForbiddenException(
        'Only administrators can create memberships.',
      );
    }

    const code = dto.membershipCode.trim().toUpperCase();
    this.validateDates(dto.registrationDate, dto.expirationDate, true);

    const userExists = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      select: { id: true },
    });
    if (!userExists) {
      throw new NotFoundException(`User #${dto.userId} was not found.`);
    }

    try {
      const created = await this.prisma.membership.create({
        data: {
          userId: dto.userId,
          createdById: currentUser.id,
          membershipCode: code,
          plan: PLAN_TO_PRISMA[dto.plan],
          registrationDate: toUtcDate(dto.registrationDate),
          expirationDate: toUtcDate(dto.expirationDate),
          status: dto.status,
        },
      });
      return toMembershipOutput(created);
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException(
          `User #${dto.userId} already has a membership or code "${code}" is already assigned.`,
        );
      }
      throw error;
    }
  }

  /**
   * Atomic customer + membership creation:
   * Both writes (`users` and `memberships`) succeed or roll back together.
   */
  async registerCustomerWithMembership(
    dto: RegisterMemberDto,
    currentUser: AuthenticatedUser,
  ): Promise<MembershipWithUser> {
    if (currentUser.role !== 'admin') {
      throw new ForbiddenException(
        'Only administrators can register member subscriptions.',
      );
    }

    const email = dto.email.trim().toLowerCase();
    const code = dto.membershipCode.trim().toUpperCase();
    this.validateDates(dto.registrationDate, dto.expirationDate, true);
    const passwordHash = await argon2.hash(dto.password ?? code);

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name: dto.name.trim(),
            email,
            passwordHash,
            role: 'customer',
            ...(dto.branchId !== undefined ? { branchId: dto.branchId } : {}),
          },
        });

        return tx.membership.create({
          data: {
            userId: user.id,
            createdById: currentUser.id,
            membershipCode: code,
            plan: PLAN_TO_PRISMA[dto.plan],
            registrationDate: toUtcDate(dto.registrationDate),
            expirationDate: toUtcDate(dto.expirationDate),
            status: dto.status,
          },
          include: { user: true },
        });
      });

      return toMembershipOutput(created, true);
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException(
          `Email "${email}" or membership code "${code}" is already in use.`,
        );
      }
      if (isPrismaError(error, 'P2003')) {
        throw new NotFoundException(`Branch #${dto.branchId} was not found.`);
      }
      throw error;
    }
  }

  async update(
    id: number,
    dto: UpdateMembershipDto,
    currentUser: AuthenticatedUser,
  ): Promise<Membership> {
    const existing = await this.prisma.membership.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Membership #${id} was not found.`);
    }

    if (
      currentUser.role !== 'admin' &&
      existing.createdById !== currentUser.id
    ) {
      throw new ForbiddenException(
        'You do not have permission to modify this membership.',
      );
    }

    if (dto.userId !== undefined) {
      const userExists = await this.prisma.user.findUnique({
        where: { id: dto.userId },
        select: { id: true },
      });
      if (!userExists) {
        throw new NotFoundException(`User #${dto.userId} was not found.`);
      }
    }

    const nextRegistration =
      dto.registrationDate ?? toIsoDate(existing.registrationDate);
    const nextExpiration =
      dto.expirationDate ?? toIsoDate(existing.expirationDate);
    this.validateDates(
      nextRegistration,
      nextExpiration,
      dto.registrationDate !== undefined,
    );

    const nextCode =
      dto.membershipCode !== undefined
        ? dto.membershipCode.trim().toUpperCase()
        : undefined;

    try {
      const updated = await this.prisma.membership.update({
        where: { id },
        data: {
          ...(dto.userId !== undefined ? { userId: dto.userId } : {}),
          ...(nextCode !== undefined ? { membershipCode: nextCode } : {}),
          ...(dto.plan !== undefined ? { plan: PLAN_TO_PRISMA[dto.plan] } : {}),
          registrationDate: toUtcDate(nextRegistration),
          expirationDate: toUtcDate(nextExpiration),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
        },
      });
      return toMembershipOutput(updated);
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException(
          'That user already has a membership or the membership code is already assigned.',
        );
      }
      throw error;
    }
  }

  async remove(id: number, currentUser: AuthenticatedUser): Promise<void> {
    const existing = await this.prisma.membership.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Membership #${id} was not found.`);
    }

    if (
      currentUser.role !== 'admin' &&
      existing.createdById !== currentUser.id
    ) {
      throw new ForbiddenException(
        'You do not have permission to delete this membership.',
      );
    }

    await this.prisma.membership.delete({ where: { id } });
  }

  private validateDates(
    registrationDate: string,
    expirationDate: string,
    checkNotFutureRegistration: boolean,
  ): void {
    if (checkNotFutureRegistration && registrationDate > todayIso()) {
      throw new BadRequestException(
        'registrationDate cannot be in the future.',
      );
    }
    if (expirationDate <= registrationDate) {
      throw new BadRequestException(
        'expirationDate must be strictly after registrationDate.',
      );
    }
  }
}
