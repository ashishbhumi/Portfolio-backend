import { RequestTimeoutException, type CallHandler, type ExecutionContext } from '@nestjs/common';
import { Expose } from 'class-transformer';
import { delay, firstValueFrom, of } from 'rxjs';

import { Paginated } from '@/common/interfaces/paginated.interface';

import { serialize } from './serialize.interceptor';
import { TimeoutInterceptor } from './timeout.interceptor';

const ctx = {} as ExecutionContext;
const handler = (value: unknown, ms = 0): CallHandler => ({
  handle: () => of(value).pipe(delay(ms)),
});

describe('TimeoutInterceptor', () => {
  it('passes fast handlers through', async () => {
    await expect(
      firstValueFrom(new TimeoutInterceptor(50).intercept(ctx, handler('ok'))),
    ).resolves.toBe('ok');
  });

  it('turns slow handlers into 408', async () => {
    await expect(
      firstValueFrom(new TimeoutInterceptor(20).intercept(ctx, handler('late', 80))),
    ).rejects.toBeInstanceOf(RequestTimeoutException);
  });
});

class AdminOut {
  @Expose() name: string;
  @Expose() email: string;
}

describe('serialize', () => {
  const admin = {
    name: 'Owner',
    email: 'o@x.dev',
    passwordHash: 'argon2…',
    twoFactorSecret: 'S3CR3T',
  };

  it('drops fields not marked @Expose', () => {
    expect(serialize(AdminOut, admin)).toEqual({ name: 'Owner', email: 'o@x.dev' });
  });

  it('handles arrays and Paginated', () => {
    expect(serialize(AdminOut, [admin])).toEqual([{ name: 'Owner', email: 'o@x.dev' }]);
    const page = serialize(AdminOut, new Paginated([admin], 1, 1, 20)) as Paginated<AdminOut>;
    expect(page).toBeInstanceOf(Paginated);
    expect(page.items[0]).toEqual({ name: 'Owner', email: 'o@x.dev' });
  });
});
