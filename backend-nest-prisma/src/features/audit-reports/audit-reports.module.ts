import { Module } from '@nestjs/common';
import { PrismaModule } from '@app/database';
import { RedisModule } from '@app/redis';
import { AuthModule } from '../authentication/auth.module';
import { AuditModule } from '../audit/audit.module';
import { AuditReportsController } from './audit-reports.controller';
import { AuditReportsGateway } from './audit-reports.gateway';
import { AuditReportsService } from './audit-reports.service';

@Module({
  imports: [PrismaModule, RedisModule, AuthModule, AuditModule],
  controllers: [AuditReportsController],
  providers: [
    AuditReportsService,
    AuditReportsGateway,
  ],
  exports: [AuditReportsService, AuditReportsGateway],
})
export class AuditReportsModule {}

