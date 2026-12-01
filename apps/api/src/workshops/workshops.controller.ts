import { Controller, Get, Param } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { workshopIdSchema } from './workshop.schemas.js';
import { WorkshopsService } from './workshops.service.js';
import type { WorkshopResponse } from './workshop.types.js';

@Controller('workshops')
@Public()
export class WorkshopsController {
  constructor(private readonly workshopsService: WorkshopsService) {}

  @Get()
  findAll(): Promise<WorkshopResponse[]> {
    return this.workshopsService.findAll();
  }

  @Get(':id')
  findOne(
    @Param('id', { schema: workshopIdSchema }) id: string,
  ): Promise<WorkshopResponse> {
    return this.workshopsService.findOne(id);
  }
}
