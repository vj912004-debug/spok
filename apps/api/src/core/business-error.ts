import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';

/** Plain-language business rule failure (HTTP 400) with optional field errors. */
export class BusinessError extends BadRequestException {
  constructor(message: string, fieldErrors?: Record<string, string>) {
    super({ statusCode: 400, error: 'Business rule', message, fieldErrors });
  }
}

export const notFound = (what: string) => new NotFoundException(`${what} was not found.`);
export const duplicate = (message: string, fieldErrors?: Record<string, string>) =>
  new ConflictException({ statusCode: 409, error: 'Duplicate', message, fieldErrors });
