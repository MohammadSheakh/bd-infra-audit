import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import {
  createCorrelationId,
  HttpExceptionFilter,
  LoggingInterceptor,
  runWithCorrelationId,
  sanitizeLogText,
  TransformResponseInterceptor,
} from '@app/common';
import helmet from 'helmet';
import compression from 'compression';
import { NestFactory } from '@nestjs/core';
import type { NextFunction, Request, Response } from 'express';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log', 'debug', 'verbose'],
    rawBody: true,
  });

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT', 6733);
  const apiPrefix = configService.get<string>('API_PREFIX', 'api/v1');
  const nodeEnv = configService.get<string>('NODE_ENV', 'development');
  const customerWebUrl = configService.get<string>(
    'CUSTOMER_WEB_URL',
    'http://localhost:3000',
  );
  const adminWebUrl = configService.get<string>(
    'ADMIN_WEB_URL',
    'http://localhost:3001',
  );

  app.use((request: Request, response: Response, next: NextFunction) => {
    const correlationId = createCorrelationId(
      request.headers['x-correlation-id'] ?? request.headers['x-request-id'],
    );
    response.setHeader('X-Correlation-ID', correlationId);
    runWithCorrelationId(correlationId, next);
  });

  app.use(helmet());

  const rawOrigins = [
    customerWebUrl,
    adminWebUrl,
    'http://localhost:3000',
    'http://localhost:3001',
  ];
  const allowedOrigins = rawOrigins
    .flatMap((url) => (url ? url.split(',') : []))
    .map((url) => url.trim().replace(/\/$/, ''))
    .filter((url) => url.length > 0);

  app.enableCors({
    origin: (requestOrigin, callback) => {
      if (!requestOrigin) {
        return callback(null, true);
      }
      const normalizedOrigin = requestOrigin.replace(/\/$/, '');
      const isAllowed =
        allowedOrigins.includes(normalizedOrigin) ||
        /^https?:\/\/localhost(:\d+)?$/.test(normalizedOrigin) ||
        /^https?:\/\/127\.0\.0\.1(:\d+)?$/.test(normalizedOrigin);

      if (isAllowed) {
        return callback(null, true);
      }
      return callback(
        new Error(`Origin ${requestOrigin} not allowed by CORS policy`),
        false,
      );
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'X-Correlation-ID',
      'X-Request-ID',
    ],
    exposedHeaders: [
      'X-RateLimit-Limit',
      'X-RateLimit-Remaining',
      'X-RateLimit-Reset',
      'X-Correlation-ID',
    ],
  });

  app.use(compression());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
      validationError: {
        target: false,
        value: false,
      },
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new TransformResponseInterceptor());
  app.useGlobalInterceptors(new LoggingInterceptor());

  app.setGlobalPrefix(apiPrefix, {
    exclude: ['/socket.io', '/socket.io/(.*)', 'health/live', 'health/ready'],
  });

  if (nodeEnv !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('BD InfraAudit API')
      .setDescription('Infrastructure audit reports, voting, comments, and moderated YouTube suggestions API')
      .setVersion('1.0.0')
      .addBearerAuth({
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your JWT token',
      })
      .addTag('National Infrastructure Audit')
      .addTag('Authentication')
      .addTag('Users')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: {
        persistAuthorization: true,
      },
    });
  }

  app.enableShutdownHooks();
  await app.listen(port, '0.0.0.0');
  logger.log(`BD InfraAudit API running on http://localhost:${port}/${apiPrefix}`);
}

bootstrap().catch((error) => {
  const logger = new Logger('Bootstrap');
  logger.error(`Failed to start application: ${sanitizeLogText(error)}`);
  process.exit(1);
});
