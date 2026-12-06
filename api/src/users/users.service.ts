import {
  ConflictException,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import type { User as PrismaUser } from '@prisma/client';
import * as argon2 from 'argon2';
import { isPrismaError } from '../prisma/prisma-errors.js';
import type { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import type { PublicUser, UserRole } from './entities/user.entity.js';

function toPublicUser(row: PrismaUser): PublicUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    branchId: row.branchId,
  };
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters?: {
    role?: UserRole;
    email?: string;
  }): Promise<PublicUser[]> {
    const hasEmailFilter =
      filters?.email !== undefined && filters.email.trim() !== '';

    const rows = await this.prisma.user.findMany({
      where: {
        ...(filters?.role ? { role: filters.role } : {}),
        ...(hasEmailFilter
          ? {
              email: {
                equals: filters.email!.trim().toLowerCase(),
                mode: 'insensitive',
              },
            }
          : {}),
      },
      orderBy: { id: 'asc' },
    });

    return rows.map(toPublicUser);
  }

  async findOne(
    id: number,
    currentUser: AuthenticatedUser,
  ): Promise<PublicUser> {
    if (currentUser.role === 'customer' && currentUser.id !== id) {
      throw new ForbiddenException('You can only view your own profile.');
    }

    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User #${id} was not found.`);
    }
    return toPublicUser(user);
  }

  async create(dto: CreateUserDto): Promise<PublicUser> {
    const email = dto.email.trim().toLowerCase();
    const passwordHash = await argon2.hash(dto.password);
    try {
      const created = await this.prisma.user.create({
        data: {
          name: dto.name.trim(),
          email,
          passwordHash,
          role: dto.role,
          ...(dto.branchId !== undefined ? { branchId: dto.branchId } : {}),
        },
      });
      return toPublicUser(created);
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

  async update(
    id: number,
    dto: UpdateUserDto,
    currentUser: AuthenticatedUser,
  ): Promise<PublicUser> {
    if (currentUser.role !== 'admin' && currentUser.id !== id) {
      throw new ForbiddenException('You can only update your own account.');
    }

    if (
      currentUser.role !== 'admin' &&
      dto.role !== undefined &&
      dto.role !== currentUser.role
    ) {
      throw new ForbiddenException(
        'Only administrators can change user roles.',
      );
    }

    const email =
      dto.email !== undefined ? dto.email.trim().toLowerCase() : undefined;
    const passwordHash =
      dto.password !== undefined ? await argon2.hash(dto.password) : undefined;

    try {
      const updated = await this.prisma.user.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(email !== undefined ? { email } : {}),
          ...(passwordHash !== undefined ? { passwordHash } : {}),
          ...(dto.role !== undefined ? { role: dto.role } : {}),
          ...(dto.branchId !== undefined ? { branchId: dto.branchId } : {}),
        },
      });
      return toPublicUser(updated);
    } catch (error) {
      if (isPrismaError(error, 'P2025')) {
        throw new NotFoundException(`User #${id} was not found.`);
      }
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

  async remove(id: number, currentUser: AuthenticatedUser): Promise<void> {
    if (currentUser.role !== 'admin') {
      throw new ForbiddenException('Only administrators can delete users.');
    }
    if (currentUser.id === id) {
      throw new ForbiddenException(
        'You cannot delete your own active administrator account.',
      );
    }

    // Transaction: deleting a user and any linked membership must succeed or fail together
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({ where: { id } });
      if (!existing) {
        throw new NotFoundException(`User #${id} was not found.`);
      }
      await tx.membership.deleteMany({ where: { userId: id } });
      await tx.user.delete({ where: { id } });
    });
  }
}
