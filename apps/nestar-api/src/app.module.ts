import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver } from '@nestjs/apollo';
import { AppResolver } from './app.resolver.js';
import { ComponentsModule } from './components/components.module.js';
import { DatabaseModule } from './database/database.module.js';
import { T } from './libs/types/common.js';
import { SocketModule } from './socket/socket.module.js';
export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot(),
    GraphQLModule.forRoot({
      driver: ApolloDriver,
      playground: true,
      uploads: false,
      autoSchemaFile: true,
      formatError: (error: T) => {
        console.log('error:', error);
        const graphQLFormattedError = {
          message: 
          error?.extensions?.exception?.response?.message ||
          error?.extensions?.response?.message ||
          error?.message,
      };
      console.log('GRAPHQL GLOBAL ERR:',
        graphQLFormattedError);
      return graphQLFormattedError;
    },
    }),
ComponentsModule,
  DatabaseModule,
  SocketModule, 
  ],
controllers: [AppController],
  providers: [AppService, AppResolver],
})
export class AppModule { }
