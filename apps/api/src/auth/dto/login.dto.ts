import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;

  /** Required when user.twoFactorEnabled */
  @IsOptional()
  @IsString()
  totpCode?: string;
}
