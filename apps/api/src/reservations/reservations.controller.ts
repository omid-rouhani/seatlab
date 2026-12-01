import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  Param,
  Post,
  Res,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { Response } from 'express';
import {
  createReservationSchema,
  idempotencyKeySchema,
  reservationWorkshopIdSchema,
} from './reservation.schemas.js';
import type {
  CreateReservation,
  ReservationBody,
} from './reservation.types.js';
import { ReservationsService } from './reservations.service.js';

@Controller('workshops/:workshopId/reservations')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Post()
  async reserve(
    @CurrentUser('id') actorId: string,
    @Param('workshopId', { schema: reservationWorkshopIdSchema })
    workshopId: string,
    @Body({ schema: createReservationSchema }) body: CreateReservation,
    @Headers('idempotency-key') rawKey: unknown,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ReservationBody> {
    // Unlike @Body/@Param, this Nest version has no @Headers schema overload.
    const parsedKey = idempotencyKeySchema.safeParse(rawKey);
    if (!parsedKey.success) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'INVALID_IDEMPOTENCY_KEY',
        message: 'Idempotency-Key must contain a UUID',
      });
    }

    const outcome = await this.reservationsService.reserve({
      actorId,
      workshopId,
      quantity: body.quantity,
      key: parsedKey.data,
    });

    // The transaction has committed before status, headers, or body are sent.
    response.status(outcome.statusCode);
    response.setHeader('Idempotency-Replayed', String(outcome.replayed));
    response.setHeader('Cache-Control', 'no-store');
    return outcome.body;
  }
}
