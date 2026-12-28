import { Logger, Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { type Connection, ConnectionStates } from 'mongoose';

import { dbConfig } from '@/core/config';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [dbConfig.KEY],
      useFactory: (db: ConfigType<typeof dbConfig>) => ({
        uri: db.uri,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        // Unique (slug, email) and TTL (lead retention) indexes are part of correctness,
        // so they are created on boot everywhere. createIndex is a no-op when they exist,
        // and every collection here is small.
        autoIndex: true,
        connectionFactory: (connection: Connection) => {
          const logger = new Logger('Database');
          if (connection.readyState === ConnectionStates.connected) logger.log('Mongo connected');
          connection.on('connected', () => logger.log('Mongo connected'));
          connection.on('disconnected', () => logger.log('Mongo disconnected'));
          return connection;
        },
      }),
    }),
  ],
})
export class DatabaseModule {}
