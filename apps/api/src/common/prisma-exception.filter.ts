import {
  ArgumentsHost,
  Catch,
  ConflictException,
  ExceptionFilter,
  HttpException,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';

/**
 * Maps known Prisma errors to meaningful HTTP responses instead of raw 500s.
 * Anything unmapped is logged with its code and returned as a generic 500 —
 * Prisma error details (table/column names) never reach the client.
 */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly log = new Logger(PrismaExceptionFilter.name);

  catch(
    exception: Prisma.PrismaClientKnownRequestError,
    host: ArgumentsHost,
  ): void {
    const mapped = this.toHttpException(exception);
    const response = host.switchToHttp().getResponse<Response>();
    response.status(mapped.getStatus()).json(mapped.getResponse());
  }

  private toHttpException(
    exception: Prisma.PrismaClientKnownRequestError,
  ): HttpException {
    switch (exception.code) {
      case 'P2002':
        return new ConflictException('A record with this value already exists');
      case 'P2003':
        return new ConflictException(
          'This record is referenced by other data and cannot be modified',
        );
      case 'P2025':
        return new NotFoundException('Record not found');
      default:
        this.log.error(
          `Unhandled Prisma error ${exception.code}: ${exception.message}`,
        );
        return new InternalServerErrorException('Unexpected database error');
    }
  }
}
