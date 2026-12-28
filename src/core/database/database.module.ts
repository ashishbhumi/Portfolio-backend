import { Logger, Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { type Connection, ConnectionStates } from 'mongoose';

import { appConfig, dbConfig } from '@/core/config';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [dbConfig.KEY, appConfig.KEY],
      useFactory: (db: ConfigType<typeof dbConfig>, app: ConfigType<typeof appConfig>) => ({
        uri: db.uri,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        // Indexes are built automatically in dev/test. In production, build them deliberately.
        autoIndex: !app.isProd,
        connectionFactory: (connection: Connection) => {
          const logger = new Logger('Database');
          if (connection.readyState === ConnectionStates.connected) logger.log('Mongo connected');
          connection.on('connected', () => logger.log('Mongo connected'));
          connection.on('disconnected', () => logger.warn('Mongo disconnected'));
          return connection;
        },
      }),
    }),
  ],
})
export class DatabaseModule {}
