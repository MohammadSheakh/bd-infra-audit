import { Module } from '@nestjs/common';
import { PrismaModule } from '@app/database';
import { AuthModule } from '../authentication/auth.module';
import { AuditModule } from '../audit/audit.module';
import { CapitalFlightController } from './capital-flight.controller';
import { CapitalFlightService } from './capital-flight.service';

@Module({
  imports: [PrismaModule, AuthModule, AuditModule],
  controllers: [CapitalFlightController],
  providers: [CapitalFlightService],
  exports: [CapitalFlightService],
})
export class CapitalFlightModule {}

