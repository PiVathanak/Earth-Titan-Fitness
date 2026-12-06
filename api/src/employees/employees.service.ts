import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { isPrismaError } from '../prisma/prisma-errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateEmployeeDto } from './dto/create-employee.dto.js';
import { UpdateEmployeeDto } from './dto/update-employee.dto.js';
import type { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface.js';
import type { Employee } from './entities/employee.entity.js';

const EMPLOYEE_INCLUDE = {
  branch: {
    select: {
      id: true,
      name: true,
    },
  },
} satisfies Prisma.EmployeeInclude;

type EmployeeWithBranch = Prisma.EmployeeGetPayload<{
  include: typeof EMPLOYEE_INCLUDE;
}>;

function toEmployeeOutput(row: EmployeeWithBranch): Employee {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    branchId: row.branchId,
    userId: row.userId,
    createdById: row.createdById,
    branch: {
      id: row.branch.id,
      name: row.branch.name,
    },
  };
}

@Injectable()
export class EmployeesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query?: string): Promise<Employee[]> {
    const q = query?.trim();
    const rows = await this.prisma.employee.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { branch: { name: { contains: q, mode: 'insensitive' } } },
            ],
          }
        : undefined,
      include: EMPLOYEE_INCLUDE,
      orderBy: { id: 'asc' },
    });

    return rows.map(toEmployeeOutput);
  }

  async findOne(id: number): Promise<Employee> {
    const row = await this.prisma.employee.findUnique({
      where: { id },
      include: EMPLOYEE_INCLUDE,
    });
    if (!row) {
      throw new NotFoundException(`Employee #${id} was not found.`);
    }
    return toEmployeeOutput(row);
  }

  async create(
    dto: CreateEmployeeDto,
    currentUser: AuthenticatedUser,
  ): Promise<Employee> {
    if (currentUser.role !== 'admin') {
      throw new ForbiddenException('Only administrators can create employees.');
    }

    try {
      const created = await this.prisma.employee.create({
        data: {
          name: dto.name.trim(),
          role: 'staff',
          branchId: dto.branchId,
          createdById: currentUser.id,
        },
        include: EMPLOYEE_INCLUDE,
      });
      return toEmployeeOutput(created);
    } catch (error) {
      if (isPrismaError(error, 'P2003')) {
        throw new NotFoundException(`Branch #${dto.branchId} was not found.`);
      }
      throw error;
    }
  }

  async update(
    id: number,
    dto: UpdateEmployeeDto,
    currentUser: AuthenticatedUser,
  ): Promise<Employee> {
    const existing = await this.prisma.employee.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Employee #${id} was not found.`);
    }
    if (
      currentUser.role !== 'admin' &&
      existing.createdById !== currentUser.id
    ) {
      throw new ForbiddenException(
        'You do not have permission to update this employee.',
      );
    }

    try {
      const updated = await this.prisma.employee.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.branchId !== undefined ? { branchId: dto.branchId } : {}),
          role: 'staff',
        },
        include: EMPLOYEE_INCLUDE,
      });
      return toEmployeeOutput(updated);
    } catch (error) {
      if (isPrismaError(error, 'P2003')) {
        throw new NotFoundException(`Branch #${dto.branchId} was not found.`);
      }
      throw error;
    }
  }

  async remove(id: number, currentUser: AuthenticatedUser): Promise<void> {
    const existing = await this.prisma.employee.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Employee #${id} was not found.`);
    }
    if (
      currentUser.role !== 'admin' &&
      existing.createdById !== currentUser.id
    ) {
      throw new ForbiddenException(
        'You do not have permission to delete this employee.',
      );
    }

    await this.prisma.employee.delete({ where: { id } });
  }
}
