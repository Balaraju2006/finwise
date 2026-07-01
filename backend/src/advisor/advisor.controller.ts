import { Controller, Get, Post, Delete, Body, Query, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AdvisorService } from './advisor.service';
import { AlertsService } from './alerts.service';

@UseGuards(AuthGuard('jwt'))
@Controller('advisor')
export class AdvisorController {
  constructor(
    private advisorService: AdvisorService,
    private alertsService: AlertsService,
  ) {}

  @Get('advice')
  getAdvice(@Request() req, @Query('month') month?: string) {
    return this.advisorService.getAdvice(req.user.userId, month);
  }

  @Get('alerts')
  getAlerts(@Request() req) {
    return this.alertsService.getAlerts(req.user.userId);
  }

  @Post('chat')
  chat(@Request() req, @Body('message') message: string) {
    return this.advisorService.chat(req.user.userId, message);
  }

  @Delete('chat/history')
  clearHistory(@Request() req) {
    return this.advisorService.clearHistory(req.user.userId);
  }
}
