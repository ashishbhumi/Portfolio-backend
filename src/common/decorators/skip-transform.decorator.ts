import { SetMetadata } from '@nestjs/common';

export const SKIP_TRANSFORM_KEY = 'response:skip-transform';

/** Return the handler's value as-is, without the success envelope (health, webhooks, files). */
export const SkipTransform = () => SetMetadata(SKIP_TRANSFORM_KEY, true);
