import { Module } from '@nestjs/common';
import { AdvisorService } from './advisor.service';
import { AdvisorController } from './advisor.controller';
import { AlertsService } from './alerts.service';
import { TransactionsModule } from '../transactions/transactions.module';

@Module({
  imports: [TransactionsModule],
  providers: [AdvisorService, AlertsService],
  controllers: [AdvisorController],
})
export class AdvisorModule {}
