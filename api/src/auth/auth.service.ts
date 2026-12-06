import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  MembershipPlan as PrismaMembershipPlan,
  MembershipStatus,
  type User as PrismaUser,
} from '@prisma/client';
import * as argon2 from 'argon2';
import type {
  Membership,
  MembershipPlan,
} from '../memberships/entities/membership.entity.js';
import { isPrismaError } from '../prisma/prisma-errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { PublicUser } from '../users/entities/user.entity.js';
import { getJwtSecret } from './constants.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import type { JwtPayload } from './interfaces/jwt-payload.interface.js';

export interface AuthResponse {
  token: string;
  accessToken: string;
  user: PublicUser;
  membership?: Membership;
}

const PLAN_TO_PRISMA: Record<MembershipPlan, PrismaMembershipPlan> = {
  'Titan Month-to-Month': PrismaMembershipPlan.TITAN_MONTH_TO_MONTH,
  'Titan Standard Iron': PrismaMembershipPlan.TITAN_STANDARD_IRON,
  'Titan Pro Black': PrismaMembershipPlan.TITAN_PRO_BLACK,
};

const PLAN_MONTHS: Record<MembershipPlan, number> = {
  'Titan Month-to-Month': 1,
  'Titan Standard Iron': 6,
  'Titan Pro Black': 12,
};

function toPublicUser(row: PrismaUser): PublicUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    branchId: row.branchId,
  };
}

function todayIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function addMonthsIso(isoDate: string, months: number): string {
  const [y = 2026, m = 1, d = 1] = isoDate.split('-').map(Number);
  const totalMonths = y * 12 + (m - 1) + months;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonthIndex = ((totalMonths % 12) + 12) % 12;
  const daysInTargetMonth = new Date(
    Date.UTC(targetYear, targetMonthIndex + 1, 0),
  ).getUTCDate();
  const clampedDay = Math.min(d, daysInTargetMonth);
  return `${String(targetYear).padStart(4, '0')}-${String(targetMonthIndex + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
}

function toUtcDate(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const email = dto.email.trim().toLowerCase();
    const passwordHash = await argon2.hash(dto.password);
    const plan: MembershipPlan = dto.plan ?? 'Titan Month-to-Month';
    const registrationDate = todayIso();
    const expirationDate = addMonthsIso(registrationDate, PLAN_MONTHS[plan]);

    try {
      const { user, membership } = await this.prisma.$transaction(
        async (tx) => {
          const createdUser = await tx.user.create({
            data: {
              name: dto.name.trim(),
              email,
              passwordHash,
              role: 'customer',
              ...(dto.branchId !== undefined ? { branchId: dto.branchId } : {}),
            },
          });

          let membershipCode = '';
          for (let attempt = 0; attempt < 10; attempt++) {
            const candidate = `ETF-${String(Math.floor(10000 + Math.random() * 90000))}`;
            const exists = await tx.membership.findUnique({
              where: { membershipCode: candidate },
              select: { id: true },
            });
            if (!exists) {
              membershipCode = candidate;
              break;
            }
          }
          if (!membershipCode) {
            membershipCode = `ETF-${String(10000 + (createdUser.id % 90000)).padStart(5, '0')}`;
          }

          const createdMembership = await tx.membership.create({
            data: {
              userId: createdUser.id,
              createdById: createdUser.id,
              membershipCode,
              plan: PLAN_TO_PRISMA[plan],
              registrationDate: toUtcDate(registrationDate),
              expirationDate: toUtcDate(expirationDate),
              status: MembershipStatus.active,
            },
          });

          return { user: createdUser, membership: createdMembership };
        },
      );

      const publicUser = toPublicUser(user);
      const token = await this.signToken(publicUser);

      return {
        token,
        accessToken: token,
        user: publicUser,
        membership: {
          id: membership.id,
          userId: membership.userId,
          createdById: membership.createdById,
          membershipCode: membership.membershipCode,
          plan,
          registrationDate: toIsoDate(membership.registrationDate),
          expirationDate: toIsoDate(membership.expirationDate),
          status: membership.status,
        },
      };
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException(
          `A user with email "${email}" already exists.`,
        );
      }
      if (isPrismaError(error, 'P2003')) {
        throw new NotFoundException(`Branch #${dto.branchId} was not found.`);
      }
      throw error;
    }
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: {
        email: {
          equals: email,
          mode: 'insensitive',
        },
      },
      include: { membership: true },
    });

    if (!user) {
      throw new UnauthorizedException('Email or password is incorrect.');
    }

    const validPassword = await this.verifyPassword(
      user.passwordHash,
      dto.password,
    );
    if (!validPassword) {
      throw new UnauthorizedException('Email or password is incorrect.');
    }

    if (dto.role !== undefined && user.role !== dto.role) {
      throw new ForbiddenException(
        `This account is not a ${dto.role} account. Choose the correct tab.`,
      );
    }

    if (user.role === 'customer' && dto.gymId !== undefined) {
      const normalizedGymId = dto.gymId.trim().toUpperCase();
      if (
        !user.membership ||
        user.membership.membershipCode !== normalizedGymId
      ) {
        throw new UnauthorizedException('Gym ID does not match this account.');
      }
    }

    const publicUser = toPublicUser(user);
    const token = await this.signToken(publicUser);

    return {
      token,
      accessToken: token,
      user: publicUser,
    };
  }

  async getProfile(userId: number): Promise<PublicUser> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('Authenticated user no longer exists.');
    }
    return toPublicUser(user);
  }

  private async verifyPassword(
    storedHash: string,
    plainPassword: string,
  ): Promise<boolean> {
    try {
      return await argon2.verify(storedHash, plainPassword);
    } catch {
      return false;
    }
  }

  private async signToken(user: PublicUser): Promise<string> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      branchId: user.branchId ?? null,
    };
    return this.jwtService.signAsync(payload, {
      secret: getJwtSecret(),
    });
  }
}
