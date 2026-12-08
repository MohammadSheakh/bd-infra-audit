import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import Redis from 'ioredis';
import { EvidenceGrade, Prisma, YoutubeSuggestionStatus } from '@prisma/client';
import { PrismaService } from '@app/database';
import { REDIS_CLIENT } from '@app/redis';
import { PaginateResult, StructuredLogger, UserPayload } from '@app/common';
import { AuditService } from '../audit/audit.service';
import { AuditReportsGateway } from './audit-reports.gateway';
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

@Injectable()
export class AuditReportsService {
  private readonly logger = new StructuredLogger(AuditReportsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly systemAudit: AuditService,
    private readonly wsGateway: AuditReportsGateway,
    @Inject(REDIS_CLIENT) private readonly redisClient: Redis | null,
  ) {}

  /**
   * Extracts canonical 11-character YouTube video ID from standard watch, share, shorts, embed URLs or raw ID
   */
  extractYoutubeVideoId(input: string): string | null {
    const trimmed = (input || '').trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
      return trimmed;
    }
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtube\.com\/watch\?.+&v=)([a-zA-Z0-9_-]{11})/,
      /youtu\.be\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/live\/([a-zA-Z0-9_-]{11})/,
    ];
    for (const pattern of patterns) {
      const match = trimmed.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }
    return null;
  }

  async getMacroSummary() {
    const [agg, gradeGroups, categoryGroups, topOverruns, topDelays] = await Promise.all([
      this.prisma.auditProject.aggregate({
        where: { isDeleted: false },
        _count: { id: true },
        _sum: {
          originalCostBdt: true,
          revisedCostBdt: true,
        },
        _avg: {
          costIncreasePct: true,
          delayYears: true,
        },
      }),
      this.prisma.auditProject.groupBy({
        by: ['overallGrade'],
        where: { isDeleted: false },
        _count: { id: true },
      }),
      this.prisma.auditProject.groupBy({
        by: ['category'],
        where: { isDeleted: false },
        _count: { id: true },
        _sum: {
          originalCostBdt: true,
          revisedCostBdt: true,
        },
        _avg: {
          costIncreasePct: true,
          delayYears: true,
        },
      }),
      this.prisma.auditProject.findMany({
        where: { isDeleted: false },
        orderBy: { costIncreasePct: 'desc' },
        take: 8,
        select: {
          projectNumber: true,
          slug: true,
          titleBn: true,
          titleEn: true,
          category: true,
          overallGrade: true,
          originalCostBdt: true,
          revisedCostBdt: true,
          costIncreasePct: true,
          delayYears: true,
        },
      }),
      this.prisma.auditProject.findMany({
        where: { isDeleted: false },
        orderBy: { delayYears: 'desc' },
        take: 8,
        select: {
          projectNumber: true,
          slug: true,
          titleBn: true,
          titleEn: true,
          category: true,
          overallGrade: true,
          originalCostBdt: true,
          revisedCostBdt: true,
          costIncreasePct: true,
          delayYears: true,
        },
      }),
    ]);

    const gradeCounts = new Map<EvidenceGrade, number>();
    for (const g of gradeGroups) {
      gradeCounts.set(g.overallGrade, g._count.id);
    }

    const gradeDistribution = (['A', 'B', 'C', 'D'] as EvidenceGrade[]).map((grade) => ({
      grade,
      count: gradeCounts.get(grade) ?? 0,
    }));

    const categoryBreakdown = categoryGroups
      .map((c) => ({
        category: c.category,
        count: c._count.id,
        originalCostBdt: Number(c._sum.originalCostBdt ?? 0),
        revisedCostBdt: Number(c._sum.revisedCostBdt ?? 0),
        avgCostIncreasePct: Number(Number(c._avg.costIncreasePct ?? 0).toFixed(2)),
        avgDelayYears: Number(Number(c._avg.delayYears ?? 0).toFixed(2)),
      }))
      .sort((a, b) => b.revisedCostBdt - a.revisedCostBdt);

    const mapChartRow = (p: (typeof topOverruns)[number]) => ({
      projectNumber: p.projectNumber,
      slug: p.slug,
      titleBn: p.titleBn,
      titleEn: p.titleEn,
      category: p.category,
      overallGrade: p.overallGrade,
      originalCostBdt: Number(p.originalCostBdt),
      revisedCostBdt: Number(p.revisedCostBdt),
      costIncreasePct: Number(p.costIncreasePct),
      delayYears: Number(p.delayYears),
    });

    return {
      totalReportBlocks: agg._count.id,
      policyScopeCount: 85,
      totalOriginalCostBdt: Number(agg._sum.originalCostBdt ?? 0),
      totalRevisedCostBdt: Number(agg._sum.revisedCostBdt ?? 0),
      avgCostIncreasePct: Number(Number(agg._avg.costIncreasePct ?? 0).toFixed(2)),
      avgDelayYears: Number(Number(agg._avg.delayYears ?? 0).toFixed(2)),
      gradeDistribution,
      categoryBreakdown,
      topOverruns: topOverruns.map(mapChartRow),
      topDelays: topDelays.map(mapChartRow),
    };
  }

  async findAllPaginated(query: QueryAuditProjectsDto): Promise<PaginateResult<any>> {
    const { page = 1, limit = 10, sortBy = 'projectNumber', category, grade, search, isFeatured } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.AuditProjectWhereInput = {
      isDeleted: false,
      ...(category && { category }),
      ...(grade && { overallGrade: grade }),
      ...(isFeatured !== undefined && { isFeatured }),
      ...(search && {
        OR: [
          { titleBn: { contains: search, mode: 'insensitive' } },
          { titleEn: { contains: search, mode: 'insensitive' } },
          { slug: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    let orderBy: Prisma.AuditProjectOrderByWithRelationInput = { projectNumber: 'asc' };
    if (sortBy) {
      const isDesc = sortBy.startsWith('-');
      const field = isDesc ? sortBy.substring(1) : sortBy;
      orderBy = { [field]: isDesc ? 'desc' : 'asc' };
    }

    const [total, items] = await Promise.all([
      this.prisma.auditProject.count({ where }),
      this.prisma.auditProject.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: {
          id: true,
          projectNumber: true,
          slug: true,
          titleBn: true,
          titleEn: true,
          category: true,
          executiveSummary: true,
          brutalVerdict: true,
          overallGrade: true,
          originalCostBdt: true,
          revisedCostBdt: true,
          costIncreasePct: true,
          delayYears: true,
          viewCount: true,
          isCommentsLocked: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              comments: { where: { isDeleted: false, isApproved: true } },
              youtubeVideos: { where: { isDeleted: false, status: YoutubeSuggestionStatus.APPROVED } },
            },
          },
        },
      }),
    ]);

    const docs = items.map((p) => this.mapPublicProjection(p));

    return {
      docs,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async findBySlug(slug: string) {
    const project = await this.prisma.auditProject.findUnique({
      where: { slug, isDeleted: false },
      include: {
        matrixDimensions: { orderBy: { index: 'asc' } },
        narratives: { orderBy: { code: 'asc' } },
        evidenceSources: true,
        comments: {
          where: { isDeleted: false, isApproved: true },
          orderBy: [{ isPinned: 'desc' }, { upvotes: 'desc' }, { createdAt: 'desc' }],
        },
        youtubeVideos: {
          where: { isDeleted: false, status: YoutubeSuggestionStatus.APPROVED },
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            projectId: true,
            submitterName: true,
            youtubeUrl: true,
            youtubeVideoId: true,
            title: true,
            description: true,
            createdAt: true,
          },
        },
        capitalFlightLinks: {
          where: { isDeleted: false },
          orderBy: [{ recordType: 'asc' }, { displayOrder: 'asc' }],
          select: {
            id: true,
            slug: true,
            recordType: true,
            titleBn: true,
            titleEn: true,
            sector: true,
            estimatedAmountUsdBillion: true,
            amountRangeLabel: true,
            estimatedAmountBdtCrore: true,
            destinationCountry: true,
            channelMechanismBn: true,
          },
        },
      },
    });

    if (!project) {
      throw new NotFoundException(`Audit dossier '${slug}' was not found`);
    }

    return {
      ...this.mapPublicProjection(project),
      matrixDimensions: project.matrixDimensions,
      narratives: project.narratives,
      evidenceSources: project.evidenceSources,
      comments: project.comments,
      youtubeVideos: project.youtubeVideos,
      capitalFlightLinks: project.capitalFlightLinks,
    };
  }

  /**
   * Normal authenticated user suggests a YouTube video for a project.
   * Starts in PENDING status until an admin approves it for public embedding.
   */
  async suggestYoutubeVideo(
    projectId: string,
    user: UserPayload,
    dto: SuggestYoutubeVideoDto,
  ) {
    const project = await this.prisma.auditProject.findUnique({
      where: { id: projectId, isDeleted: false },
      select: { id: true, titleBn: true },
    });

    if (!project) {
      throw new NotFoundException('Target audit project not found');
    }

    const videoId = this.extractYoutubeVideoId(dto.youtubeUrl);
    if (!videoId) {
      throw new BadRequestException(
        'Invalid YouTube URL or Video ID. Provide a valid youtube.com, youtu.be, or shorts URL.',
      );
    }

    const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const submitterName = user.email ? user.email.split('@')[0] : 'Citizen User';

    const suggestion = await this.prisma.auditYoutubeVideo.create({
      data: {
        projectId,
        submittedById: user.userId,
        submitterName,
        youtubeUrl: canonicalUrl,
        youtubeVideoId: videoId,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        status: YoutubeSuggestionStatus.PENDING,
      },
    });

    this.logger.log('audit_youtube_video_suggested', {
      suggestionId: suggestion.id,
      projectId,
      videoId,
      userId: user.userId,
    });

    return suggestion;
  }

  /**
   * Public endpoint: returns only APPROVED YouTube videos for a project
   */
  async getApprovedYoutubeVideos(projectId: string) {
    const project = await this.prisma.auditProject.findUnique({
      where: { id: projectId, isDeleted: false },
      select: { id: true },
    });

    if (!project) {
      throw new NotFoundException('Target audit project not found');
    }

    return this.prisma.auditYoutubeVideo.findMany({
      where: {
        projectId,
        status: YoutubeSuggestionStatus.APPROVED,
        isDeleted: false,
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        projectId: true,
        submitterName: true,
        youtubeUrl: true,
        youtubeVideoId: true,
        title: true,
        description: true,
        createdAt: true,
      },
    });
  }

  /**
   * Admin endpoint: list suggested YouTube videos (defaults to PENDING)
   */
  async adminGetYoutubeVideos(query: QueryYoutubeVideosDto): Promise<PaginateResult<any>> {
    const { page = 1, limit = 20, status = YoutubeSuggestionStatus.PENDING, projectId } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.AuditYoutubeVideoWhereInput = {
      isDeleted: false,
      ...(status && { status }),
      ...(projectId && { projectId }),
    };

    const [total, docs] = await Promise.all([
      this.prisma.auditYoutubeVideo.count({ where }),
      this.prisma.auditYoutubeVideo.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          project: {
            select: {
              id: true,
              projectNumber: true,
              slug: true,
              titleBn: true,
            },
          },
        },
      }),
    ]);

    return {
      docs,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Admin endpoint: approve or reject a suggested YouTube video.
   * When APPROVED, becomes publicly visible as an embedded video and broadcasts via WebSocket.
   */
  async adminReviewYoutubeVideo(
    videoId: string,
    adminUser: UserPayload,
    dto: ReviewYoutubeVideoDto,
  ) {
    if (
      dto.status !== YoutubeSuggestionStatus.APPROVED &&
      dto.status !== YoutubeSuggestionStatus.REJECTED
    ) {
      throw new BadRequestException('Review status must be APPROVED or REJECTED');
    }

    const existing = await this.prisma.auditYoutubeVideo.findUnique({
      where: { id: videoId, isDeleted: false },
    });

    if (!existing) {
      throw new NotFoundException('Suggested YouTube video not found');
    }

    const updated = await this.prisma.auditYoutubeVideo.update({
      where: { id: videoId },
      data: {
        status: dto.status,
        reviewedById: adminUser.userId,
        reviewedAt: new Date(),
        rejectionReason:
          dto.status === YoutubeSuggestionStatus.REJECTED
            ? dto.rejectionReason?.trim() || 'Rejected by administrator'
            : null,
      },
    });

    await this.systemAudit.record({
      action:
        dto.status === YoutubeSuggestionStatus.APPROVED
          ? 'AUDIT_YOUTUBE_VIDEO_APPROVED'
          : 'AUDIT_YOUTUBE_VIDEO_REJECTED',
      entityType: 'AuditYoutubeVideo',
      entityId: videoId,
      actor: { userId: adminUser.userId, role: adminUser.role },
      previousValue: { status: existing.status },
      newValue: { status: updated.status, rejectionReason: updated.rejectionReason },
    });

    if (dto.status === YoutubeSuggestionStatus.APPROVED) {
      this.wsGateway.broadcastYoutubeVideoApproved(existing.projectId, {
        id: updated.id,
        projectId: updated.projectId,
        submitterName: updated.submitterName,
        youtubeUrl: updated.youtubeUrl,
        youtubeVideoId: updated.youtubeVideoId,
        title: updated.title,
        description: updated.description,
        createdAt: updated.createdAt,
      });
    }

    return updated;
  }

  async recordView(projectId: string, visitorKey: string) {
    const project = await this.prisma.auditProject.findUnique({
      where: { id: projectId, isDeleted: false },
      select: { id: true, viewCount: true },
    });

    if (!project) throw new NotFoundException('Target audit project not found');

    let shouldIncrement = true;
    if (this.redisClient && this.redisClient.status === 'ready') {
      try {
        const dedupeKey = `audit:view:${projectId}:${visitorKey}`;
        const setRes = await this.redisClient.set(dedupeKey, '1', 'EX', 600, 'NX');
        shouldIncrement = setRes === 'OK';
      } catch (err) {
        this.logger.warn('redis_view_dedupe_failed', {
          projectId,
          error: (err as Error).message,
        });
      }
    }

    if (!shouldIncrement) {
      return { viewCount: project.viewCount, counted: false };
    }

    const updated = await this.prisma.auditProject.update({
      where: { id: projectId },
      data: { viewCount: { increment: 1 } },
      select: { viewCount: true },
    });

    this.wsGateway.broadcastViewUpdate(projectId, { viewCount: updated.viewCount });

    return { viewCount: updated.viewCount, counted: true };
  }

  async addComment(projectId: string, user: UserPayload, dto: CreateAuditCommentDto) {
    const project = await this.prisma.auditProject.findUnique({
      where: { id: projectId, isDeleted: false },
      select: { id: true, isCommentsLocked: true },
    });

    if (!project) throw new NotFoundException('Project not found');
    if (project.isCommentsLocked) {
      throw new ForbiddenException('Discussion thread is currently locked by auditor governance');
    }

    const comment = await this.prisma.auditComment.create({
      data: {
        projectId,
        userId: user.userId,
        userName: user.email ? user.email.split('@')[0] : 'Citizen Auditor',
        userRole: user.role === 'admin' ? 'AUDIT_OFFICER' : 'CITIZEN',
        category: dto.category,
        content: dto.content,
      },
    });

    this.wsGateway.broadcastNewComment(projectId, comment);
    return comment;
  }

  async adminConfigureGovernance(
    projectId: string,
    adminUser: UserPayload,
    dto: AdminManipulateVoteDto,
  ) {
    const project = await this.prisma.auditProject.findUnique({
      where: { id: projectId, isDeleted: false },
    });

    if (!project) throw new NotFoundException('Project not found');

    const updated = await this.prisma.auditProject.update({
      where: { id: projectId },
      data: {
        ...(dto.isCommentsLocked !== undefined && { isCommentsLocked: dto.isCommentsLocked }),
        ...(dto.isFeatured !== undefined && { isFeatured: dto.isFeatured }),
        ...(dto.viewCount !== undefined && { viewCount: Math.max(0, dto.viewCount) }),
      },
    });

    await this.systemAudit.record({
      action: 'AUDIT_GOVERNANCE_CONFIGURED',
      entityType: 'AuditProject',
      entityId: projectId,
      actor: { userId: adminUser.userId, role: adminUser.role },
      previousValue: {
        isCommentsLocked: project.isCommentsLocked,
        isFeatured: project.isFeatured,
        viewCount: project.viewCount,
      },
      newValue: dto,
    });

    return updated;
  }

  async adminGetProjects(query: QueryAdminAuditProjectsDto): Promise<PaginateResult<any>> {
    const {
      page = 1,
      limit = 12,
      sortBy = 'projectNumber',
      category,
      grade,
      search,
      isFeatured,
      status = 'ACTIVE',
      voteVisibility,
      commentsState,
      minDelayYears,
    } = query;
    const skip = (page - 1) * limit;
    const trimmedSearch = search?.trim();
    const numericSearch =
      trimmedSearch && /^\d+$/.test(trimmedSearch) ? Number(trimmedSearch) : null;

    const where: Prisma.AuditProjectWhereInput = {
      ...(status === 'ACTIVE' && { isDeleted: false }),
      ...(status === 'DELETED' && { isDeleted: true }),
      ...(category && { category }),
      ...(grade && { overallGrade: grade }),
      ...(isFeatured !== undefined && { isFeatured }),
      ...(voteVisibility === 'VISIBLE' && { isVoteCountHidden: false }),
      ...(voteVisibility === 'HIDDEN' && { isVoteCountHidden: true }),
      ...(commentsState === 'OPEN' && { isCommentsLocked: false }),
      ...(commentsState === 'LOCKED' && { isCommentsLocked: true }),
      ...(minDelayYears !== undefined && { delayYears: { gte: minDelayYears } }),
      ...(trimmedSearch && {
        OR: [
          { titleBn: { contains: trimmedSearch, mode: 'insensitive' } },
          { titleEn: { contains: trimmedSearch, mode: 'insensitive' } },
          { slug: { contains: trimmedSearch, mode: 'insensitive' } },
          ...(numericSearch !== null ? [{ projectNumber: numericSearch }] : []),
        ],
      }),
    };

    const allowedSortFields = new Set([
      'projectNumber',
      'costIncreasePct',
      'delayYears',
      'originalCostBdt',
      'revisedCostBdt',
      'viewCount',
      'updatedAt',
      'createdAt',
    ]);
    let orderBy: Prisma.AuditProjectOrderByWithRelationInput = { projectNumber: 'asc' };
    if (sortBy) {
      const isDesc = sortBy.startsWith('-');
      const field = isDesc ? sortBy.substring(1) : sortBy;
      if (allowedSortFields.has(field)) {
        orderBy = { [field]: isDesc ? 'desc' : 'asc' };
      }
    }

    const [total, docs] = await Promise.all([
      this.prisma.auditProject.count({ where }),
      this.prisma.auditProject.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: {
          id: true,
          projectNumber: true,
          slug: true,
          titleBn: true,
          titleEn: true,
          category: true,
          overallGrade: true,
          originalCostBdt: true,
          revisedCostBdt: true,
          costIncreasePct: true,
          delayYears: true,
          viewCount: true,
          isCommentsLocked: true,
          isFeatured: true,
          isDeleted: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              matrixDimensions: true,
              comments: { where: { isDeleted: false } },
              youtubeVideos: { where: { isDeleted: false } },
            },
          },
        },
      }),
    ]);

    return {
      docs,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async adminGetProjectById(id: string) {
    const project = await this.prisma.auditProject.findUnique({
      where: { id },
      include: {
        matrixDimensions: { orderBy: { index: 'asc' } },
        narratives: { orderBy: { code: 'asc' } },
        evidenceSources: true,
      },
    });
    if (!project) {
      throw new NotFoundException('Audit project not found');
    }
    return project;
  }

  async adminCreateProject(adminUser: UserPayload, dto: CreateAuditProjectDto) {
    const conflict = await this.prisma.auditProject.findFirst({
      where: {
        OR: [{ projectNumber: dto.projectNumber }, { slug: dto.slug.trim() }],
      },
      select: { id: true, projectNumber: true, slug: true },
    });
    if (conflict) {
      throw new ConflictException(
        conflict.projectNumber === dto.projectNumber
          ? `Project number #${dto.projectNumber} already exists`
          : `Slug '${dto.slug}' already exists`,
      );
    }

    const computedPct =
      dto.costIncreasePct !== undefined
        ? dto.costIncreasePct
        : dto.originalCostBdt > 0
          ? Number((((dto.revisedCostBdt - dto.originalCostBdt) / dto.originalCostBdt) * 100).toFixed(2))
          : 0;

    const created = await this.prisma.$transaction(async (tx) => {
      const project = await tx.auditProject.create({
        data: {
          projectNumber: dto.projectNumber,
          slug: dto.slug.trim(),
          titleBn: dto.titleBn.trim(),
          titleEn: dto.titleEn.trim(),
          category: dto.category,
          executiveSummary: dto.executiveSummary.trim(),
          brutalVerdict: dto.brutalVerdict.trim(),
          overallGrade: dto.overallGrade ?? EvidenceGrade.B,
          originalCostBdt: dto.originalCostBdt,
          revisedCostBdt: dto.revisedCostBdt,
          costIncreasePct: computedPct,
          delayYears: dto.delayYears,
          isFeatured: dto.isFeatured ?? false,
          isVoteCountHidden: dto.isVoteCountHidden ?? false,
          isCommentsLocked: dto.isCommentsLocked ?? false,
          ...(dto.dimensions?.length && {
            matrixDimensions: {
              create: dto.dimensions.map((d, idx) => ({
                index: d.index ?? idx + 1,
                topic: d.topic.trim(),
                findings: d.findings.trim(),
                grade: d.grade,
              })),
            },
          }),
          ...(dto.narratives?.length && {
            narratives: {
              create: dto.narratives.map((n) => ({
                code: n.code.trim(),
                heading: n.heading.trim(),
                body: n.body.trim(),
              })),
            },
          }),
          ...(dto.evidenceSources?.length && {
            evidenceSources: {
              create: dto.evidenceSources.map((s) => ({
                citation: s.citation.trim(),
              })),
            },
          }),
        },
        include: {
          matrixDimensions: { orderBy: { index: 'asc' } },
          narratives: { orderBy: { code: 'asc' } },
          evidenceSources: true,
        },
      });

      await this.systemAudit.record(
        {
          action: 'AUDIT_PROJECT_CREATED',
          entityType: 'AuditProject',
          entityId: project.id,
          actor: { userId: adminUser.userId, role: adminUser.role },
          newValue: {
            projectNumber: project.projectNumber,
            slug: project.slug,
            titleBn: project.titleBn,
            overallGrade: project.overallGrade,
          },
        },
        tx,
      );

      return project;
    });

    return created;
  }

  async adminUpdateProject(id: string, adminUser: UserPayload, dto: UpdateAuditProjectDto) {
    const existing = await this.prisma.auditProject.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Audit project not found');
    }

    if (dto.projectNumber !== undefined || dto.slug !== undefined) {
      const conflict = await this.prisma.auditProject.findFirst({
        where: {
          id: { not: id },
          OR: [
            ...(dto.projectNumber !== undefined ? [{ projectNumber: dto.projectNumber }] : []),
            ...(dto.slug !== undefined ? [{ slug: dto.slug.trim() }] : []),
          ],
        },
        select: { projectNumber: true, slug: true },
      });
      if (conflict) {
        throw new ConflictException(
          conflict.projectNumber === dto.projectNumber
            ? `Project number #${dto.projectNumber} is already used by another project`
            : `Slug '${dto.slug}' is already used by another project`,
        );
      }
    }

    const nextOrig = dto.originalCostBdt ?? Number(existing.originalCostBdt);
    const nextRev = dto.revisedCostBdt ?? Number(existing.revisedCostBdt);
    const nextPct =
      dto.costIncreasePct !== undefined
        ? dto.costIncreasePct
        : dto.originalCostBdt !== undefined || dto.revisedCostBdt !== undefined
          ? nextOrig > 0
            ? Number((((nextRev - nextOrig) / nextOrig) * 100).toFixed(2))
            : 0
          : undefined;

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.dimensions !== undefined) {
        await tx.auditDimension.deleteMany({ where: { projectId: id } });
      }
      if (dto.narratives !== undefined) {
        await tx.auditNarrative.deleteMany({ where: { projectId: id } });
      }
      if (dto.evidenceSources !== undefined) {
        await tx.auditSourceRecord.deleteMany({ where: { projectId: id } });
      }

      const project = await tx.auditProject.update({
        where: { id },
        data: {
          ...(dto.projectNumber !== undefined && { projectNumber: dto.projectNumber }),
          ...(dto.slug !== undefined && { slug: dto.slug.trim() }),
          ...(dto.titleBn !== undefined && { titleBn: dto.titleBn.trim() }),
          ...(dto.titleEn !== undefined && { titleEn: dto.titleEn.trim() }),
          ...(dto.category !== undefined && { category: dto.category }),
          ...(dto.executiveSummary !== undefined && { executiveSummary: dto.executiveSummary.trim() }),
          ...(dto.brutalVerdict !== undefined && { brutalVerdict: dto.brutalVerdict.trim() }),
          ...(dto.overallGrade !== undefined && { overallGrade: dto.overallGrade }),
          ...(dto.originalCostBdt !== undefined && { originalCostBdt: dto.originalCostBdt }),
          ...(dto.revisedCostBdt !== undefined && { revisedCostBdt: dto.revisedCostBdt }),
          ...(nextPct !== undefined && { costIncreasePct: nextPct }),
          ...(dto.delayYears !== undefined && { delayYears: dto.delayYears }),
          ...(dto.isFeatured !== undefined && { isFeatured: dto.isFeatured }),
          ...(dto.isVoteCountHidden !== undefined && { isVoteCountHidden: dto.isVoteCountHidden }),
          ...(dto.isCommentsLocked !== undefined && { isCommentsLocked: dto.isCommentsLocked }),
          ...(dto.isDeleted !== undefined && { isDeleted: dto.isDeleted }),
          ...(dto.dimensions !== undefined && {
            matrixDimensions: {
              create: dto.dimensions.map((d, idx) => ({
                index: d.index ?? idx + 1,
                topic: d.topic.trim(),
                findings: d.findings.trim(),
                grade: d.grade,
              })),
            },
          }),
          ...(dto.narratives !== undefined && {
            narratives: {
              create: dto.narratives.map((n) => ({
                code: n.code.trim(),
                heading: n.heading.trim(),
                body: n.body.trim(),
              })),
            },
          }),
          ...(dto.evidenceSources !== undefined && {
            evidenceSources: {
              create: dto.evidenceSources.map((s) => ({
                citation: s.citation.trim(),
              })),
            },
          }),
        },
        include: {
          matrixDimensions: { orderBy: { index: 'asc' } },
          narratives: { orderBy: { code: 'asc' } },
          evidenceSources: true,
        },
      });

      await this.systemAudit.record(
        {
          action: 'AUDIT_PROJECT_UPDATED',
          entityType: 'AuditProject',
          entityId: id,
          actor: { userId: adminUser.userId, role: adminUser.role },
          previousValue: {
            projectNumber: existing.projectNumber,
            slug: existing.slug,
            overallGrade: existing.overallGrade,
            originalCostBdt: Number(existing.originalCostBdt),
            revisedCostBdt: Number(existing.revisedCostBdt),
            isDeleted: existing.isDeleted,
          },
          newValue: {
            projectNumber: project.projectNumber,
            slug: project.slug,
            overallGrade: project.overallGrade,
            originalCostBdt: Number(project.originalCostBdt),
            revisedCostBdt: Number(project.revisedCostBdt),
            isDeleted: project.isDeleted,
          },
        },
        tx,
      );

      return project;
    });

    return updated;
  }

  async adminDeleteProject(id: string, adminUser: UserPayload) {
    const existing = await this.prisma.auditProject.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Audit project not found');
    }

    const updated = await this.prisma.auditProject.update({
      where: { id },
      data: { isDeleted: true },
    });

    await this.systemAudit.record({
      action: 'AUDIT_PROJECT_DELETED',
      entityType: 'AuditProject',
      entityId: id,
      actor: { userId: adminUser.userId, role: adminUser.role },
      previousValue: { isDeleted: existing.isDeleted },
      newValue: { isDeleted: true },
    });

    return updated;
  }

  private mapPublicProjection(project: any) {
    return {
      id: project.id,
      projectNumber: project.projectNumber,
      slug: project.slug,
      titleBn: project.titleBn,
      titleEn: project.titleEn,
      category: project.category,
      executiveSummary: project.executiveSummary,
      brutalVerdict: project.brutalVerdict,
      overallGrade: project.overallGrade,
      originalCostBdt: project.originalCostBdt,
      revisedCostBdt: project.revisedCostBdt,
      costIncreasePct: project.costIncreasePct,
      delayYears: project.delayYears,
      viewCount: project.viewCount ?? 0,
      isCommentsLocked: project.isCommentsLocked,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
      commentsCount: project._count?.comments ?? undefined,
      approvedYoutubeVideosCount: project._count?.youtubeVideos ?? undefined,
    };
  }
}
