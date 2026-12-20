import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { DomainError } from '@sumesh/domain';
import type { Response } from 'express';

/** Business-rule errors from @sumesh/domain become HTTP 400 with the plain-language message. */
@Catch(DomainError)
export class DomainErrorFilter implements ExceptionFilter {
  catch(e: DomainError, host: ArgumentsHost) {
    host.switchToHttp().getResponse<Response>().status(400).json({ statusCode: 400, error: 'Business rule', message: e.message, fieldErrors: e.fieldErrors });
  }
}
