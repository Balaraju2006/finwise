import { Controller, Get, Post, Delete, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { TransactionsService } from './transactions.service';
import { CreateTransactionDto } from './dto/transaction.dto';

@UseGuards(AuthGuard('jwt'))
@Controller('transactions')
export class TransactionsController {
  constructor(private txService: TransactionsService) {}

  @Post()
  create(@Request() req, @Body() dto: CreateTransactionDto) {
    return this.txService.create(req.user.userId, dto);
  }

  @Get()
  findAll(@Request() req, @Query('month') month?: string) {
    return this.txService.findAll(req.user.userId, month);
  }

  @Get('summary')
  summary(@Request() req, @Query('month') month: string) {
    const m = month ?? new Date().toISOString().slice(0, 7);
    return this.txService.getSummary(req.user.userId, m);
  }

  @Delete(':id')
  delete(@Request() req, @Param('id') id: string) {
    return this.txService.delete(id, req.user.userId);
  }
}
