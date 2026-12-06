import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import type { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface.js';
import { CreateMembershipDto } from './dto/create-membership.dto.js';
import { RegisterMemberDto } from './dto/register-member.dto.js';
import { UpdateMembershipDto } from './dto/update-membership.dto.js';
import type {
  Membership,
  MembershipStatus,
  MembershipWithUser,
} from './entities/membership.entity.js';
import { MembershipsService } from './memberships.service.js';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('memberships')
export class MembershipsController {
  constructor(private readonly membershipsService: MembershipsService) {}

  @Roles('customer', 'employee', 'admin')
  @Get()
  findAll(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Query('_expand') expand?: string,
    @Query('userId') userId?: string,
    @Query('membershipCode') membershipCode?: string,
    @Query('status') status?: MembershipStatus,
    @Query('_page') page?: string,
    @Query('_limit') limit?: string,
  ): Promise<MembershipWithUser[]> {
    return this.membershipsService.findAll(
      {
        expand,
        userId,
        membershipCode,
        status,
        page,
        limit,
      },
      currentUser,
    );
  }

  @Roles('customer', 'employee', 'admin')
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: AuthenticatedUser,
    @Query('_expand') expand?: string,
  ): Promise<MembershipWithUser> {
    return this.membershipsService.findOne(id, expand, currentUser);
  }

  @Roles('admin')
  @Post()
  create(
    @Body() createMembershipDto: CreateMembershipDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<Membership> {
    return this.membershipsService.create(createMembershipDto, currentUser);
  }

  @Roles('admin')
  @Post('register')
  register(
    @Body() registerMemberDto: RegisterMemberDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<MembershipWithUser> {
    return this.membershipsService.registerCustomerWithMembership(
      registerMemberDto,
      currentUser,
    );
  }

  @Roles('admin')
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateMembershipDto: UpdateMembershipDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<Membership> {
    return this.membershipsService.update(id, updateMembershipDto, currentUser);
  }

  @Roles('admin')
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<void> {
    return this.membershipsService.remove(id, currentUser);
  }
}
