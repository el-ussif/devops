import { IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';

export class InitPaymentDto {
  @IsString()
  @MinLength(8)
  invoiceId!: string;

  /** Partial payment in smallest currency unit; defaults to remaining balance. */
  @IsOptional()
  @IsInt()
  @Min(1)
  amountCents?: number;
}
