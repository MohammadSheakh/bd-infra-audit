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
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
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
import type { Request } from 'express';
import { AuditReportsService } from './audit-reports.service';
import {
  AdminManipulateVoteDto,
  CreateAuditCommentDto,
  CreateAuditProjectDto,
  QueryAdminAuditProjectsDto,
  QueryAuditProjectsDto,
  QueryYoutubeVideosDto,
  ReviewYoutubeVideoDto,
  SuggestYoutubeVideoDto,
  UpdateAuditProjectDto,
} from './dto';

@ApiTags('National Infrastructure Audit')
@Controller('audit-reports')
@UseGuards(AuthGuard, RolesGuard, PermissionsGuard, SlidingWindowRateLimitGuard)
@UseInterceptors(TransformResponseInterceptor)
export class AuditReportsController {
  constructor(private readonly auditService: AuditReportsService) {}

  @Get()
  @Public()
  @RateLimit({ windowMs: 60 * 1000, max: 120 })
  @ApiOperation({
    summary: 'Paginated discovery feed of 53 audited dossier blocks compiled from the 85-point development audit scope',
  })
  @ApiResponse({ status: 200, description: 'Paginated audit project list' })
  async getAllProjects(@Query() query: QueryAuditProjectsDto) {
    return this.auditService.findAllPaginated(query);
  }

  @Get('summary')
  @Public()
  @RateLimit({ windowMs: 60 * 1000, max: 120 })
  @ApiOperation({
    summary: 'Dynamic macro summary (SUM/AVG/COUNT) across all active audit report blocks',
  })
  @ApiResponse({ status: 200, description: 'Macro infrastructure audit summary' })
  async getMacroSummary() {
    return this.auditService.getMacroSummary();
  }

  @Get('admin/projects')
  @Roles('admin', 'superadmin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin paginated project management feed with search and filters' })
  async adminGetProjects(@Query() query: QueryAdminAuditProjectsDto) {
    return this.auditService.adminGetProjects(query);
  }

  @Get('admin/projects/:id')
  @Roles('admin', 'superadmin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get full editable audit project dossier by UUID (Admin)' })
  async adminGetProjectById(@Param('id') id: string) {
    return this.auditService.adminGetProjectById(id);
  }

  @Post('admin/projects')
  @Roles('admin', 'superadmin')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new infrastructure audit project dossier (Admin)' })
  async adminCreateProject(
    @Body() dto: CreateAuditProjectDto,
    @CurrentUser() adminUser: UserPayload,
  ) {
    return this.auditService.adminCreateProject(adminUser, dto);
  }

  @Patch('admin/projects/:id')
  @Roles('admin', 'superadmin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update an audit project dossier and nested dimensions/narratives/sources (Admin)' })
  async adminUpdateProject(
    @Param('id') id: string,
    @Body() dto: UpdateAuditProjectDto,
    @CurrentUser() adminUser: UserPayload,
  ) {
    return this.auditService.adminUpdateProject(id, adminUser, dto);
  }

  @Delete('admin/projects/:id')
  @Roles('admin', 'superadmin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Soft-delete an audit project dossier (Admin)' })
  async adminDeleteProject(
    @Param('id') id: string,
    @CurrentUser() adminUser: UserPayload,
  ) {
    return this.auditService.adminDeleteProject(id, adminUser);
  }

  @Get('admin/youtube-suggestions')
  @Roles('admin', 'superadmin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin queue for pending/reviewed YouTube video suggestions' })
  async adminGetYoutubeSuggestions(@Query() query: QueryYoutubeVideosDto) {
    return this.auditService.adminGetYoutubeVideos(query);
  }

  @Patch('admin/youtube-suggestions/:videoId/review')
  @Roles('admin', 'superadmin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Approve or reject a suggested YouTube video for public embedding' })
  async adminReviewYoutubeSuggestion(
    @Param('videoId') videoId: string,
    @Body() dto: ReviewYoutubeVideoDto,
    @CurrentUser() adminUser: UserPayload,
  ) {
    return this.auditService.adminReviewYoutubeVideo(videoId, adminUser, dto);
  }

  @Get(':slug')
  @Public()
  @RateLimit({ windowMs: 60 * 1000, max: 150 })
  @ApiOperation({ summary: 'Get full project dossier including 16-point table, narrative, approved videos and verified sources' })
  @ApiParam({ name: 'slug', example: 'padma-multipurpose-bridge' })
  async getProjectBySlug(
    @Param('slug') slug: string,
  ) {
    return this.auditService.findBySlug(slug);
  }

  @Get(':id/youtube-videos')
  @Public()
  @RateLimit({ windowMs: 60 * 1000, max: 120 })
  @ApiOperation({ summary: 'Public list of approved embedded YouTube videos for a project' })
  async getApprovedYoutubeVideos(@Param('id') projectId: string) {
    return this.auditService.getApprovedYoutubeVideos(projectId);
  }

  @Post(':id/youtube-suggestions')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @RateLimit({ windowMs: 60 * 1000, max: 10 })
  @ApiOperation({ summary: 'Suggest a YouTube video for admin approval (Authenticated Users)' })
  async suggestYoutubeVideo(
    @Param('id') projectId: string,
    @Body() dto: SuggestYoutubeVideoDto,
    @CurrentUser() user: UserPayload,
  ) {
    return this.auditService.suggestYoutubeVideo(projectId, user, dto);
  }

  @Post(':id/view')
  @Public()
  @HttpCode(HttpStatus.OK)
  @RateLimit({ windowMs: 60 * 1000, max: 60 })
  @ApiOperation({ summary: 'Record a dossier visit and return updated view count' })
  async recordProjectView(
    @Param('id') projectId: string,
    @Req() req: Request,
  ) {
    const forwarded = req.headers['x-forwarded-for'];
    const ip =
      (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : null) ||
      req.ip ||
      'unknown';
    const ua = req.headers['user-agent'] || 'unknown';
    const visitorKey = Buffer.from(`${ip}|${ua.slice(0, 80)}`).toString('base64url').slice(0, 48);
    return this.auditService.recordView(projectId, visitorKey);
  }

  @Post(':id/comments')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @RateLimit({ windowMs: 60 * 1000, max: 10 })
  @ApiOperation({ summary: 'Post categorized evidence or commentary' })
  async postComment(
    @Param('id') projectId: string,
    @Body() dto: CreateAuditCommentDto,
    @CurrentUser() user: UserPayload,
  ) {
    return this.auditService.addComment(projectId, user, dto);
  }

  @Patch(':id/admin-governance')
  @Roles('admin', 'superadmin')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Administrative governance of comment lock, featured flag, and view count',
  })
  async adminSetGovernance(
    @Param('id') projectId: string,
    @Body() dto: AdminManipulateVoteDto,
    @CurrentUser() adminUser: UserPayload,
  ) {
    return this.auditService.adminConfigureGovernance(projectId, adminUser, dto);
  }
}
