import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AuthGuard,
  PermissionsGuard,
  Public,
  RateLimit,
  Roles,
  RolesGuard,
  SlidingWindowRateLimitGuard,
  TransformResponseInterceptor,
  User as CurrentUser,
} from '@app/common';
import type { UserPayload } from '@app/common';
import { CapitalFlightService } from './capital-flight.service';
import {
  CreateCapitalFlightRecordDto,
  QueryCapitalFlightDto,
  UpdateCapitalFlightRecordDto,
} from './dto/capital-flight.dto';

@ApiTags('Capital Flight & Lost Billions')
@Controller('capital-flight')
@UseGuards(AuthGuard, RolesGuard, PermissionsGuard, SlidingWindowRateLimitGuard)
@UseInterceptors(TransformResponseInterceptor)
export class CapitalFlightController {
  constructor(private readonly capitalFlightService: CapitalFlightService) {}

  @Get()
  @Public()
  @RateLimit({ windowMs: 60 * 1000, max: 120 })
  @ApiOperation({
    summary: 'Public capital flight dashboard ($234B sector breakdown, flow, dossiers, destinations, and sources)',
  })
  async getPublicDashboard(@Query() query: QueryCapitalFlightDto) {
    return this.capitalFlightService.getPublicDashboard(query);
  }

  @Get('admin/records')
  @Roles('admin', 'superadmin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin paginated capital flight records list' })
  async adminGetRecords(@Query() query: QueryCapitalFlightDto) {
    return this.capitalFlightService.adminGetRecords(query);
  }

  @Get('admin/records/:id')
  @Roles('admin', 'superadmin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get capital flight record by UUID (Admin)' })
  async adminGetRecordById(@Param('id') id: string) {
    return this.capitalFlightService.adminGetRecordById(id);
  }

  @Post('admin/records')
  @Roles('admin', 'superadmin')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a capital flight sector or entity dossier record (Admin)' })
  async adminCreateRecord(
    @Body() dto: CreateCapitalFlightRecordDto,
    @CurrentUser() adminUser: UserPayload,
  ) {
    return this.capitalFlightService.adminCreateRecord(adminUser, dto);
  }

  @Patch('admin/records/:id')
  @Roles('admin', 'superadmin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a capital flight record and linked projects (Admin)' })
  async adminUpdateRecord(
    @Param('id') id: string,
    @Body() dto: UpdateCapitalFlightRecordDto,
    @CurrentUser() adminUser: UserPayload,
  ) {
    return this.capitalFlightService.adminUpdateRecord(id, adminUser, dto);
  }

  @Delete('admin/records/:id')
  @Roles('admin', 'superadmin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Soft-delete a capital flight record (Admin)' })
  async adminDeleteRecord(
    @Param('id') id: string,
    @CurrentUser() adminUser: UserPayload,
  ) {
    return this.capitalFlightService.adminDeleteRecord(id, adminUser);
  }

  @Get(':slug')
  @Public()
  @RateLimit({ windowMs: 60 * 1000, max: 120 })
  @ApiOperation({ summary: 'Get single capital flight record with linked infrastructure projects' })
  async getBySlug(@Param('slug') slug: string) {
    return this.capitalFlightService.findBySlug(slug);
  }
}

