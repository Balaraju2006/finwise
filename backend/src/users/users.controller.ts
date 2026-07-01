import { Controller, Get, Patch, Body, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { PrismaService } from '../prisma/prisma.service';

@UseGuards(AuthGuard('jwt'))
@Controller('users')
export class UsersController {
  constructor(private prisma: PrismaService) {}

  @Get('me')
  getMe(@Request() req) {
    return this.prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { id: true, name: true, email: true, monthlyIncome: true, savingsGoal: true, createdAt: true },
    });
  }

  @Patch('me')
  updateMe(@Request() req, @Body() body: { monthlyIncome?: number; savingsGoal?: number; name?: string }) {
    return this.prisma.user.update({
      where: { id: req.user.userId },
      data: body,
      select: { id: true, name: true, email: true, monthlyIncome: true, savingsGoal: true },
    });
  }
}
