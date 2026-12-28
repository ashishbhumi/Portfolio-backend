import { Body, Controller, Get, Module, Param, Post, Query } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Type } from 'class-transformer';
import { IsEmail, IsString, MinLength, ValidateNested } from 'class-validator';
import request from 'supertest';

import { Public } from '@/common/decorators/public.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';
import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';
import { AppException } from '@/common/exceptions/app.exception';
import { Paginated } from '@/common/interfaces/paginated.interface';
import { ParseObjectIdPipe } from '@/common/pipes/parse-object-id.pipe';

import { API, createTestApp } from './utils/create-test-app';

class ContactDto {
  @IsString() @MinLength(2) name: string;
  @IsEmail() email: string;
}
class EchoDto {
  @ValidateNested() @Type(() => ContactDto) contact: ContactDto;
}

/** Test-only routes that exercise the conventions. Never shipped. */
@Public()
@Controller('_debug')
class DebugController {
  @Post('echo')
  @ResponseMessage('Echoed')
  echo(@Body() body: EchoDto) {
    return body;
  }

  @Get('list')
  list(@Query() q: PaginationQueryDto) {
    return new Paginated([{ n: 1 }, { n: 2 }], 42, q.page, q.limit);
  }

  @Get('items/:id')
  item(@Param('id', ParseObjectIdPipe) id: string) {
    return { id };
  }

  @Get('conflict')
  conflict() {
    throw AppException.conflict('Slug already exists', { slug: 'Already exists' });
  }

  @Get('boom')
  boom() {
    throw new Error('secret internal detail');
  }
}
@Module({ controllers: [DebugController] })
class DebugModule {}

describe('API conventions (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp({ imports: [DebugModule] });
  });
  afterAll(() => app.close());

  it('wraps success in the envelope with message + requestId', async () => {
    const res = await request(app.getHttpServer())
      .post(`${API}/_debug/echo`)
      .send({ contact: { name: 'Riya', email: 'riya@acme.in' } })
      .expect(201);
    expect(res.body).toMatchObject({
      success: true,
      message: 'Echoed',
      data: { contact: { name: 'Riya', email: 'riya@acme.in' } },
    });
    expect(res.body.requestId).toBe(res.headers['x-request-id']);
    expect(typeof res.body.timestamp).toBe('string');
  });

  it('returns nested field errors for invalid bodies', async () => {
    const res = await request(app.getHttpServer())
      .post(`${API}/_debug/echo`)
      .send({ contact: { name: 'R', email: 'nope' } })
      .expect(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Object.keys(res.body.error.fields)).toEqual(
      expect.arrayContaining(['contact.name', 'contact.email']),
    );
  });

  it('rejects unknown fields (whitelist)', async () => {
    const res = await request(app.getHttpServer())
      .post(`${API}/_debug/echo`)
      .send({ contact: { name: 'Riya', email: 'riya@acme.in' }, isAdmin: true })
      .expect(400);
    expect(res.body.error.fields).toHaveProperty('isAdmin');
  });

  it('moves pagination into meta', async () => {
    const res = await request(app.getHttpServer())
      .get(`${API}/_debug/list?page=2&limit=10`)
      .expect(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.meta).toEqual({ page: 2, limit: 10, total: 42, totalPages: 5 });
  });

  it.each(['page=0', 'limit=500', 'sort=;drop'])('rejects bad pagination (%s)', async (qs) => {
    const res = await request(app.getHttpServer()).get(`${API}/_debug/list?${qs}`).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects malformed ObjectIds with 400', async () => {
    const res = await request(app.getHttpServer()).get(`${API}/_debug/items/abc`).expect(400);
    expect(res.body.error).toMatchObject({ code: 'BAD_REQUEST', message: 'Invalid id' });
  });

  it('passes AppException code + fields through', async () => {
    const res = await request(app.getHttpServer()).get(`${API}/_debug/conflict`).expect(409);
    expect(res.body.error).toEqual({
      code: 'CONFLICT',
      message: 'Slug already exists',
      fields: { slug: 'Already exists' },
    });
  });

  it('hides internal error details (500)', async () => {
    const res = await request(app.getHttpServer()).get(`${API}/_debug/boom`).expect(500);
    expect(res.body.error.code).toBe('INTERNAL');
    expect(JSON.stringify(res.body)).not.toContain('secret internal detail');
  });

  it('returns NOT_FOUND for unknown routes', async () => {
    const res = await request(app.getHttpServer()).get(`${API}/does-not-exist`).expect(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(res.body.requestId).toBeTruthy();
  });

  it('serves health without the envelope', async () => {
    const res = await request(app.getHttpServer()).get(`${API}/health`).expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.info.mongodb.status).toBe('up');
  });

  it('reuses a safe incoming x-request-id', async () => {
    const res = await request(app.getHttpServer())
      .get(`${API}/nope`)
      .set('x-request-id', 'client-req-12345');
    expect(res.headers['x-request-id']).toBe('client-req-12345');
  });
});
