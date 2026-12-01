import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { desc, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { workshops } from '../database/schema.js';
import type { WorkshopResponse, WorkshopRow } from './workshop.types.js';

const publicColumns = {
  id: workshops.id,
  slug: workshops.slug,
  title: workshops.title,
  capacity: workshops.capacity,
  available: workshops.available,
  createdAt: workshops.createdAt,
};

@Injectable()
export class WorkshopsService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async findAll(): Promise<WorkshopResponse[]> {
    const rows = await this.db
      .select(publicColumns)
      .from(workshops)
      .orderBy(desc(workshops.id))
      .limit(20);

    return rows.map(toResponse);
  }

  async findOne(id: string): Promise<WorkshopResponse> {
    const [row] = await this.db
      .select(publicColumns)
      .from(workshops)
      .where(eq(workshops.id, id))
      .limit(1);

    if (!row) {
      throw new NotFoundException('Workshop not found');
    }

    return toResponse(row);
  }
}

function toResponse(row: WorkshopRow): WorkshopResponse {
  return { ...row, createdAt: row.createdAt.toISOString() };
}
