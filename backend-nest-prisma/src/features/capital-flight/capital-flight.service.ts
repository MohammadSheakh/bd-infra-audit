import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CapitalFlightRecordType,
  MoneyLaunderingSector,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '@app/database';
import { PaginateResult, UserPayload } from '@app/common';
import { AuditService } from '../audit/audit.service';
import {
  CreateCapitalFlightRecordDto,
  QueryCapitalFlightDto,
  UpdateCapitalFlightRecordDto,
} from './dto/capital-flight.dto';

const OFFICIAL_SOURCES = [
  {
    id: 'ft-2025',
    title: 'Financial Times Documentary (September 2025)',
    subtitle: 'Bangladesh’s Lost Billions: Plunder in Plain Sight',
    authors: 'John Reed, Susannah Savage',
    scope: 'Investigative documentary tracking London luxury real estate, banking takeovers, and cross-border outflows.',
  },
  {
    id: 'gfi-flows',
    title: 'Global Financial Integrity (GFI) Reports',
    subtitle: 'Illicit Financial Flows to and from Developing Countries',
    authors: 'Global Financial Integrity',
    scope: 'Trade misinvoicing estimates showing $7–$8B+ average annual import/export invoice gaps.',
  },
  {
    id: 'white-paper-2024',
    title: 'White Paper on State of Bangladesh Economy (2024)',
    subtitle: 'Committee on the State of Bangladesh Economy',
    authors: 'Dr. Debapriya Bhattacharya Committee',
    scope: 'Macro-audit of ~$234B illicit outflows (2009–2024), banking sector looting, and energy capacity charges.',
  },
  {
    id: 'bfiu-bb',
    title: 'Bangladesh Bank / BFIU Filings',
    subtitle: 'Asset Recovery Task Force & Mutual Legal Assistance Requests',
    authors: 'Bangladesh Financial Intelligence Unit (BFIU)',
    scope: 'Cross-border asset tracing correspondence sent to UK, UAE, and Singapore financial regulators.',
  },
];

const PRIMARY_DESTINATIONS = [
  {
    country: 'United Kingdom (London)',
    countryBn: 'যুক্তরাজ্য (লন্ডন)',
    vehiclesBn: 'রিয়েল এস্টেট মার্কেট, অফশোর ট্রাস্ট, শেল কোম্পানি',
    rank: 1,
  },
  {
    country: 'Singapore',
    countryBn: 'সিঙ্গাপুর',
    vehiclesBn: 'কর্পোরেট হোল্ডিং, পারিবারিক অফিস ও ট্রাস্ট ব্যাংক অ্যাকাউন্ট',
    rank: 2,
  },
  {
    country: 'United Arab Emirates (Dubai)',
    countryBn: 'সংযুক্ত আরব আমিরাত (দুবাই)',
    vehiclesBn: 'গোল্ডেন ভিসা ও রিয়েল এস্টেট প্রপার্টি বিনিয়োগ',
    rank: 3,
  },
  {
    country: 'Malaysia',
    countryBn: 'মালয়েশিয়া',
    vehiclesBn: 'মালয়েশিয়া মাই সেকেন্ড হোম (MM2H) প্রকল্প',
    rank: 4,
  },
  {
    country: 'Canada',
    countryBn: 'কানাডা',
    vehiclesBn: 'টরন্টোর বেগমপাড়া আবাসন ও প্রপার্টি বিনিয়োগ',
    rank: 5,
  },
  {
    country: 'Switzerland & Tax Havens',
    countryBn: 'সুইজারল্যান্ড ও ট্যাক্স হ্যাভেন',
    vehiclesBn: 'আইল্যান্ড অব ম্যান, জার্সি, ব্রিটিশ ভার্জিন আইল্যান্ডস (BVI)',
    rank: 6,
  },
];

@Injectable()
export class CapitalFlightService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemAudit: AuditService,
  ) {}

  async getPublicDashboard(query: QueryCapitalFlightDto) {
    const { sector, search } = query;
    const trimmedSearch = search?.trim();

    const [sectorChannels, allActiveDossiers] = await Promise.all([
      this.prisma.capitalFlightRecord.findMany({
        where: {
          isDeleted: false,
          recordType: CapitalFlightRecordType.SECTOR_CHANNEL,
        },
        orderBy: [{ displayOrder: 'asc' }, { estimatedAmountUsdBillion: 'desc' }],
        include: {
          linkedProjects: {
            where: { isDeleted: false },
            select: {
              id: true,
              projectNumber: true,
              slug: true,
              titleBn: true,
              overallGrade: true,
            },
          },
        },
      }),
      this.prisma.capitalFlightRecord.findMany({
        where: {
          isDeleted: false,
          recordType: CapitalFlightRecordType.ENTITY_DOSSIER,
          ...(sector && { sector }),
          ...(trimmedSearch && {
            OR: [
              { titleBn: { contains: trimmedSearch, mode: 'insensitive' } },
              { titleEn: { contains: trimmedSearch, mode: 'insensitive' } },
              { destinationCountry: { contains: trimmedSearch, mode: 'insensitive' } },
              { methodologySummary: { contains: trimmedSearch, mode: 'insensitive' } },
            ],
          }),
        },
        orderBy: [{ displayOrder: 'asc' }, { estimatedAmountUsdBillion: 'desc' }],
        include: {
          linkedProjects: {
            where: { isDeleted: false },
            select: {
              id: true,
              projectNumber: true,
              slug: true,
              titleBn: true,
              overallGrade: true,
            },
          },
        },
      }),
    ]);

    const filteredChannels = sector
      ? sectorChannels.filter((c) => c.sector === sector)
      : sectorChannels;

    const totalUsdBillion = Number(
      sectorChannels
        .reduce((sum, c) => sum + Number(c.estimatedAmountUsdBillion || 0), 0)
        .toFixed(2),
    );
    const totalBdtCrore = Math.round(
      sectorChannels.reduce((sum, c) => sum + Number(c.estimatedAmountBdtCrore || 0), 0),
    );

    const sectorBreakdown = sectorChannels.map((c) => ({
      id: c.id,
      slug: c.slug,
      sector: c.sector,
      titleBn: c.titleBn,
      titleEn: c.titleEn,
      estimatedAmountUsdBillion: Number(c.estimatedAmountUsdBillion),
      amountRangeLabel: c.amountRangeLabel,
      estimatedAmountBdtCrore: Number(c.estimatedAmountBdtCrore),
      sharePct:
        totalUsdBillion > 0
          ? Number(((Number(c.estimatedAmountUsdBillion) / totalUsdBillion) * 100).toFixed(1))
          : 0,
      sourcePoolBn: c.sourcePoolBn,
      channelMechanismBn: c.channelMechanismBn,
      destinationCountry: c.destinationCountry,
    }));

    return {
      summary: {
        totalEstimatedUsdBillion: totalUsdBillion,
        totalEstimatedBdtCrore: totalBdtCrore,
        timeSpan: '2009–2024',
        sectorChannelCount: sectorChannels.length,
        entityDossierCount: allActiveDossiers.length,
        destinationCount: PRIMARY_DESTINATIONS.length,
      },
      sectorBreakdown,
      sectorChannels: filteredChannels,
      entityDossiers: allActiveDossiers,
      destinations: PRIMARY_DESTINATIONS,
      officialSources: OFFICIAL_SOURCES,
    };
  }

  async findBySlug(slug: string) {
    const record = await this.prisma.capitalFlightRecord.findUnique({
      where: { slug, isDeleted: false },
      include: {
        linkedProjects: {
          where: { isDeleted: false },
          select: {
            id: true,
            projectNumber: true,
            slug: true,
            titleBn: true,
            titleEn: true,
            overallGrade: true,
            costIncreasePct: true,
            delayYears: true,
          },
        },
      },
    });
    if (!record) {
      throw new NotFoundException(`Capital flight dossier '${slug}' not found`);
    }
    return record;
  }

  async adminGetRecords(query: QueryCapitalFlightDto): Promise<PaginateResult<any>> {
    const {
      page = 1,
      limit = 10,
      sector,
      recordType,
      search,
      status = 'ACTIVE',
    } = query;
    const skip = (page - 1) * limit;
    const trimmedSearch = search?.trim();

    const where: Prisma.CapitalFlightRecordWhereInput = {
      ...(status === 'ACTIVE' && { isDeleted: false }),
      ...(status === 'DELETED' && { isDeleted: true }),
      ...(sector && { sector }),
      ...(recordType && { recordType }),
      ...(trimmedSearch && {
        OR: [
          { titleBn: { contains: trimmedSearch, mode: 'insensitive' } },
          { titleEn: { contains: trimmedSearch, mode: 'insensitive' } },
          { slug: { contains: trimmedSearch, mode: 'insensitive' } },
          { destinationCountry: { contains: trimmedSearch, mode: 'insensitive' } },
        ],
      }),
    };

    const [total, docs] = await Promise.all([
      this.prisma.capitalFlightRecord.count({ where }),
      this.prisma.capitalFlightRecord.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ recordType: 'asc' }, { displayOrder: 'asc' }, { createdAt: 'desc' }],
        include: {
          linkedProjects: {
            where: { isDeleted: false },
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

  async adminGetRecordById(id: string) {
    const record = await this.prisma.capitalFlightRecord.findUnique({
      where: { id },
      include: {
        linkedProjects: {
          select: { id: true, projectNumber: true, slug: true, titleBn: true },
        },
      },
    });
    if (!record) {
      throw new NotFoundException('Capital flight record not found');
    }
    return record;
  }

  private async resolveLinkedProjectIds(slugs?: string[]) {
    if (!slugs || slugs.length === 0) return [];
    const cleaned = slugs.map((s) => s.trim()).filter(Boolean);
    if (cleaned.length === 0) return [];
    const rows = await this.prisma.auditProject.findMany({
      where: { slug: { in: cleaned }, isDeleted: false },
      select: { id: true },
    });
    return rows.map((r) => ({ id: r.id }));
  }

  async adminCreateRecord(
    adminUser: UserPayload,
    dto: CreateCapitalFlightRecordDto,
  ) {
    const existing = await this.prisma.capitalFlightRecord.findUnique({
      where: { slug: dto.slug.trim() },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException(`Slug '${dto.slug}' already exists`);
    }

    const bdtCrore =
      dto.estimatedAmountBdtCrore !== undefined
        ? dto.estimatedAmountBdtCrore
        : Math.round(dto.estimatedAmountUsdBillion * 12000);
    const connectProjects = await this.resolveLinkedProjectIds(dto.linkedProjectSlugs);

    const created = await this.prisma.capitalFlightRecord.create({
      data: {
        slug: dto.slug.trim(),
        recordType: dto.recordType ?? CapitalFlightRecordType.ENTITY_DOSSIER,
        displayOrder: dto.displayOrder ?? 1,
        titleBn: dto.titleBn.trim(),
        titleEn: dto.titleEn.trim(),
        sector: dto.sector,
        estimatedAmountUsdBillion: dto.estimatedAmountUsdBillion,
        amountRangeLabel: dto.amountRangeLabel?.trim() || null,
        estimatedAmountBdtCrore: bdtCrore,
        destinationCountry: dto.destinationCountry.trim(),
        sourcePoolBn: dto.sourcePoolBn?.trim() || null,
        channelMechanismBn: dto.channelMechanismBn?.trim() || null,
        methodologySummary: dto.methodologySummary.trim(),
        keyEntitiesExposed: (dto.keyEntitiesExposed || []).map((x) => x.trim()).filter(Boolean),
        sourcesCitation: (dto.sourcesCitation || []).map((x) => x.trim()).filter(Boolean),
        ...(connectProjects.length > 0 && {
          linkedProjects: { connect: connectProjects },
        }),
      },
      include: {
        linkedProjects: {
          select: { id: true, projectNumber: true, slug: true, titleBn: true },
        },
      },
    });

    await this.systemAudit.record({
      action: 'CAPITAL_FLIGHT_RECORD_CREATED',
      entityType: 'CapitalFlightRecord',
      entityId: created.id,
      actor: { userId: adminUser.userId, role: adminUser.role },
      newValue: {
        slug: created.slug,
        sector: created.sector,
        estimatedAmountUsdBillion: created.estimatedAmountUsdBillion,
      },
    });

    return created;
  }

  async adminUpdateRecord(
    id: string,
    adminUser: UserPayload,
    dto: UpdateCapitalFlightRecordDto,
  ) {
    const existing = await this.prisma.capitalFlightRecord.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Capital flight record not found');
    }

    if (dto.slug !== undefined && dto.slug.trim() !== existing.slug) {
      const conflict = await this.prisma.capitalFlightRecord.findUnique({
        where: { slug: dto.slug.trim() },
        select: { id: true },
      });
      if (conflict) {
        throw new ConflictException(`Slug '${dto.slug}' already exists`);
      }
    }

    const nextBdt =
      dto.estimatedAmountBdtCrore !== undefined
        ? dto.estimatedAmountBdtCrore
        : dto.estimatedAmountUsdBillion !== undefined
          ? Math.round(dto.estimatedAmountUsdBillion * 12000)
          : undefined;

    const connectProjects =
      dto.linkedProjectSlugs !== undefined
        ? await this.resolveLinkedProjectIds(dto.linkedProjectSlugs)
        : undefined;

    const updated = await this.prisma.capitalFlightRecord.update({
      where: { id },
      data: {
        ...(dto.slug !== undefined && { slug: dto.slug.trim() }),
        ...(dto.recordType !== undefined && { recordType: dto.recordType }),
        ...(dto.displayOrder !== undefined && { displayOrder: dto.displayOrder }),
        ...(dto.titleBn !== undefined && { titleBn: dto.titleBn.trim() }),
        ...(dto.titleEn !== undefined && { titleEn: dto.titleEn.trim() }),
        ...(dto.sector !== undefined && { sector: dto.sector as MoneyLaunderingSector }),
        ...(dto.estimatedAmountUsdBillion !== undefined && {
          estimatedAmountUsdBillion: dto.estimatedAmountUsdBillion,
        }),
        ...(dto.amountRangeLabel !== undefined && {
          amountRangeLabel: dto.amountRangeLabel?.trim() || null,
        }),
        ...(nextBdt !== undefined && { estimatedAmountBdtCrore: nextBdt }),
        ...(dto.destinationCountry !== undefined && {
          destinationCountry: dto.destinationCountry.trim(),
        }),
        ...(dto.sourcePoolBn !== undefined && {
          sourcePoolBn: dto.sourcePoolBn?.trim() || null,
        }),
        ...(dto.channelMechanismBn !== undefined && {
          channelMechanismBn: dto.channelMechanismBn?.trim() || null,
        }),
        ...(dto.methodologySummary !== undefined && {
          methodologySummary: dto.methodologySummary.trim(),
        }),
        ...(dto.keyEntitiesExposed !== undefined && {
          keyEntitiesExposed: dto.keyEntitiesExposed.map((x) => x.trim()).filter(Boolean),
        }),
        ...(dto.sourcesCitation !== undefined && {
          sourcesCitation: dto.sourcesCitation.map((x) => x.trim()).filter(Boolean),
        }),
        ...(dto.isDeleted !== undefined && { isDeleted: dto.isDeleted }),
        ...(connectProjects !== undefined && {
          linkedProjects: { set: connectProjects },
        }),
      },
      include: {
        linkedProjects: {
          select: { id: true, projectNumber: true, slug: true, titleBn: true },
        },
      },
    });

    await this.systemAudit.record({
      action: 'CAPITAL_FLIGHT_RECORD_UPDATED',
      entityType: 'CapitalFlightRecord',
      entityId: id,
      actor: { userId: adminUser.userId, role: adminUser.role },
      previousValue: {
        slug: existing.slug,
        sector: existing.sector,
        estimatedAmountUsdBillion: existing.estimatedAmountUsdBillion,
        isDeleted: existing.isDeleted,
      },
      newValue: {
        slug: updated.slug,
        sector: updated.sector,
        estimatedAmountUsdBillion: updated.estimatedAmountUsdBillion,
        isDeleted: updated.isDeleted,
      },
    });

    return updated;
  }

  async adminDeleteRecord(id: string, adminUser: UserPayload) {
    const existing = await this.prisma.capitalFlightRecord.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Capital flight record not found');
    }

    const updated = await this.prisma.capitalFlightRecord.update({
      where: { id },
      data: { isDeleted: true },
    });

    await this.systemAudit.record({
      action: 'CAPITAL_FLIGHT_RECORD_DELETED',
      entityType: 'CapitalFlightRecord',
      entityId: id,
      actor: { userId: adminUser.userId, role: adminUser.role },
      previousValue: { isDeleted: existing.isDeleted },
      newValue: { isDeleted: true },
    });

    return updated;
  }
}

