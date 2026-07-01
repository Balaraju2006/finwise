import { IsString, IsNumber, IsIn, IsOptional, IsDateString } from 'class-validator';

const CATEGORIES = ['food', 'transport', 'entertainment', 'utilities', 'health', 'shopping', 'income', 'other'];

export class CreateTransactionDto {
  @IsNumber()
  amount: number;

  @IsString()
  @IsIn(CATEGORIES)
  category: string;

  @IsString()
  @IsIn(['income', 'expense'])
  type: string;

  @IsString()
  @IsOptional()
  note?: string;

  @IsDateString()
  @IsOptional()
  date?: string;
}
