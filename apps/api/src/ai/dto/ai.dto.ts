import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class AiChatDto {
  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  message!: string;

  @IsOptional()
  @IsString()
  conversationId?: string;

  @IsOptional()
  @IsString()
  module?: string;

  @IsOptional()
  @IsString()
  entityType?: string;

  @IsOptional()
  @IsString()
  entityId?: string;

  /** Preferred reply language hint: en | hi | gu */
  @IsOptional()
  @IsString()
  @IsIn(['en', 'hi', 'gu'])
  locale?: string;
}

export class AiSearchDto {
  @IsString()
  @MinLength(2)
  @MaxLength(500)
  query!: string;
}

export class AiAssistDto {
  @IsString()
  @IsIn([
    'customer_organize',
    'quotation_description',
    'service_report',
    'followup_message',
    'purchase_description',
    'lead_score',
    'payment_reminder',
  ])
  assistType!: string;

  @IsOptional()
  @IsString()
  module?: string;

  /** Free-form context / rough notes from the form */
  @IsString()
  @MinLength(1)
  @MaxLength(8000)
  input!: string;

  @IsOptional()
  @IsString()
  entityId?: string;
}
