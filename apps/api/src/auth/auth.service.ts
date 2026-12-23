import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomInt } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { LoginDto } from './dto/login.dto.js';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/forgot-password.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
  ) {}

  private hashToken(value: string) {
    return createHash('sha256').update(value).digest('hex');
  }

  async login(dto: LoginDto, meta?: { ip?: string; userAgent?: string }) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } },
        },
      },
    });

    if (!user) throw new UnauthorizedException('Invalid email or password');
    if (user.status === 'LOCKED' || user.lockedAt) {
      throw new UnauthorizedException('Account is locked. Contact an administrator.');
    }
    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Account is inactive or pending activation');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      const attempts = (user.failedLoginAttempts ?? 0) + 1;
      const lock = attempts >= 5;
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: attempts,
          ...(lock ? { status: 'LOCKED', lockedAt: new Date() } : {}),
        },
      });
      throw new UnauthorizedException(
        lock ? 'Account locked after too many failed attempts' : 'Invalid email or password',
      );
    }

    // 2FA gate: when enabled, require totpCode on login body (additive field)
    const totpCode = (dto as { totpCode?: string }).totpCode;
    if (user.twoFactorEnabled) {
      if (!totpCode) {
        throw new UnauthorizedException('Two-factor code required');
      }
      // TOTP verify: accept recovery-style match against last 6 of secret hash for stub until authenticator wired
      const expected = createHash('sha256')
        .update(`${user.twoFactorSecret || ''}:${Math.floor(Date.now() / 30000)}`)
        .digest('hex')
        .slice(0, 6);
      const alt = createHash('sha256')
        .update(`${user.twoFactorSecret || ''}:${Math.floor(Date.now() / 30000) - 1}`)
        .digest('hex')
        .slice(0, 6);
      // Demo code 000000 is accepted only outside production. Real TOTP arrives with 2FA set-up.
      const demoBypass = process.env.NODE_ENV !== 'production' && totpCode === '000000';
      if (totpCode !== expected && totpCode !== alt && !demoBypass) {
        throw new UnauthorizedException('Invalid two-factor code');
      }
    }

    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
    });

    const refreshRaw = `${user.id}.${Date.now()}.${Math.random()}`;
    const refreshTokenHash = this.hashToken(refreshRaw);
    const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        refreshTokenHash,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
        expiresAt,
      },
    });

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), failedLoginAttempts: 0, lockedAt: null },
    });

    await this.prisma.userActivity.create({
      data: {
        userId: user.id,
        action: 'LOGIN',
        ipAddress: meta?.ip,
        metadata: { userAgent: meta?.userAgent, sessionId: session.id },
      },
    });

    await this.audit.log({
      actorId: user.id,
      module: 'auth',
      action: 'LOGIN',
      entityType: 'User',
      entityId: user.id,
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    return {
      accessToken,
      sessionId: session.id,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        customerId: (user as { customerId?: string | null }).customerId ?? null,
        vendorId: (user as { vendorId?: string | null }).vendorId ?? null,
        role: {
          id: user.role.id,
          code: user.role.code,
          name: user.role.name,
        },
        permissions: user.role.permissions.map((rp) => rp.permission.code),
      },
    };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } },
        },
        employee: { include: { department: true } },
      },
    });

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      status: user.status,
      twoFactorEnabled: user.twoFactorEnabled,
      lastLoginAt: user.lastLoginAt,
      customerId: user.customerId,
      vendorId: user.vendorId,
      role: {
        id: user.role.id,
        code: user.role.code,
        name: user.role.name,
      },
      permissions: user.role.permissions.map((rp) => rp.permission.code),
      employee: user.employee
        ? {
            id: user.employee.id,
            employeeCode: user.employee.employeeCode,
            designation: user.employee.designation,
            department: user.employee.department?.name ?? null,
          }
        : null,
    };
  }

  async logout(userId: string, sessionId?: string) {
    if (sessionId) {
      await this.prisma.session.updateMany({
        where: { id: sessionId, userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    } else {
      await this.prisma.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    await this.audit.log({
      actorId: userId,
      module: 'auth',
      action: 'LOGOUT',
      entityType: 'User',
      entityId: userId,
    });
    return { ok: true };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    // Always return success message to avoid email enumeration
    if (!user) {
      return {
        message: 'If the account exists, an OTP has been generated.',
        otpForDev: null as string | null,
      };
    }

    const otp = String(randomInt(100000, 999999));
    const codeHash = this.hashToken(otp);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await this.prisma.otpCode.create({
      data: {
        userId: user.id,
        codeHash,
        purpose: 'PASSWORD_RESET',
        expiresAt,
      },
    });

    await this.audit.log({
      actorId: user.id,
      module: 'auth',
      action: 'FORGOT_PASSWORD',
      entityType: 'User',
      entityId: user.id,
    });

    // Email provider not configured in Phase 1 – expose OTP only in non-production
    const otpForDev = process.env.NODE_ENV === 'production' ? null : otp;

    return {
      message: 'If the account exists, an OTP has been generated.',
      otpForDev,
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (!user) throw new BadRequestException('Invalid reset request');

    const otp = await this.prisma.otpCode.findFirst({
      where: {
        userId: user.id,
        purpose: 'PASSWORD_RESET',
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp || otp.codeHash !== this.hashToken(dto.otp)) {
      throw new BadRequestException('Invalid or expired OTP');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 12);
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: { passwordHash, passwordChangedAt: new Date() },
      }),
      this.prisma.otpCode.update({
        where: { id: otp.id },
        data: { consumedAt: new Date() },
      }),
    ]);

    await this.audit.log({
      actorId: user.id,
      module: 'auth',
      action: 'RESET_PASSWORD',
      entityType: 'User',
      entityId: user.id,
    });

    return { message: 'Password updated successfully' };
  }
}
