import { IsString, MinLength } from 'class-validator';

export class MockWebhookDto {
  @IsString()
  @MinLength(8)
  paymentId!: string;

  @IsString()
  @MinLength(4)
  secret!: string;
}
