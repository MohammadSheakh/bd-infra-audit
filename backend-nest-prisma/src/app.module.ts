import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from './config/config.module';
import { PrismaModule } from '@app/database';
import { AuthModule } from './features/authentication/auth.module';
import { UserModule } from './features/user-management/user.module';
import { AuditModule } from './features/audit/audit.module';
import { AuditReportsModule } from './features/audit-reports/audit-reports.module';
import { CapitalFlightModule } from './features/capital-flight/capital-flight.module';

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    AuthModule,
    UserModule,
    AuditModule,
    AuditReportsModule,
    CapitalFlightModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
