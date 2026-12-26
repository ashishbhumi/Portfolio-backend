import { Module } from '@nestjs/common';

/**
 * Root module. Everything hangs off this:
 *   core/    → config, database, logger… (Feature 1)
 *   common/  → guards, pipes, filters…   (Feature 2)
 *   modules/ → leads, auth, projects…    (Feature 3+)
 */
@Module({
  imports: [],
})
export class AppModule {}
