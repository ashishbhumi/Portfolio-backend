import { UseInterceptors, type Type } from '@nestjs/common';

import { SerializeInterceptor } from '@/common/interceptors/serialize.interceptor';

/**
 * Whitelist output fields: @Serialize(LeadResponseDto).
 * A new private field on the schema can never leak by accident.
 */
export const Serialize = <T>(dto: Type<T>) => UseInterceptors(new SerializeInterceptor(dto));
