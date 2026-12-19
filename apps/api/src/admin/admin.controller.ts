import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { AdminGuard } from './admin.guard';
import { AdminService } from './admin.service';

type JwtRequestUser = { userId: string };

@Controller('admin')
@UseGuards(AdminGuard)
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('stats')
  getStats() {
    return this.admin.getStats();
  }

  @Get('analytics')
  getAnalytics() {
    return this.admin.getAnalytics();
  }

  @Get('users')
  listUsers() {
    return this.admin.listUsers();
  }

  @Get('users/:id')
  getUser(@Param('id') id: string) {
    return this.admin.getUser(id);
  }

  @Get('users/:id/sessions')
  getUserSessions(@Param('id') id: string) {
    return this.admin.getUserSessions(id);
  }

  @Delete('users/:id/sessions')
  @HttpCode(HttpStatus.NO_CONTENT)
  revokeUserTokens(@Param('id') id: string) {
    return this.admin.revokeUserTokens(id);
  }

  @Delete('sessions/:tokenId')
  @HttpCode(HttpStatus.NO_CONTENT)
  revokeSession(@Param('tokenId') tokenId: string) {
    return this.admin.revokeSession(tokenId);
  }

  @Patch('users/:id/toggle-superadmin')
  toggleSuperAdmin(
    @Param('id') id: string,
    @Req() req: Request & { user: JwtRequestUser },
  ) {
    return this.admin.toggleSuperAdmin(id, req.user.userId);
  }

  @Delete('users/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteUser(
    @Param('id') id: string,
    @Req() req: Request & { user: JwtRequestUser },
  ) {
    return this.admin.deleteUser(id, req.user.userId);
  }
}
