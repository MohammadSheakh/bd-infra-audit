import {
  PrismaClient,
  UserRole,
  AuditCategory,
  EvidenceGrade,
  YoutubeSuggestionStatus,
  MoneyLaunderingSector,
  CapitalFlightRecordType,
} from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config();

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL is not defined in .env file');
}

const adapter = new PrismaPg({ connectionString: databaseUrl });
const prisma = new PrismaClient({ adapter });

interface SeedDimension {
  index: number;
  topic: string;
  findings: string;
  grade: string;
}

interface SeedNarrative {
  code: string;
  heading: string;
  body: string;
}

interface SeedSource {
  citation: string;
}

interface SeedProject {
  projectNumber: number;
  slug: string;
  titleBn: string;
  titleEn: string;
  category: string;
  executiveSummary: string;
  brutalVerdict: string;
  overallGrade: string;
  originalCostBdt: number;
  revisedCostBdt: number;
  costIncreasePct: number;
  delayYears: number;
  realUpvotes: number;
  realDownvotes: number;
  dimensions: SeedDimension[];
  narratives: SeedNarrative[];
  sources: SeedSource[];
}

interface SeedCapitalFlightRecord {
  slug: string;
  recordType: CapitalFlightRecordType;
  displayOrder: number;
  titleBn: string;
  titleEn: string;
  sector: MoneyLaunderingSector;
  estimatedAmountUsdBillion: number;
  amountRangeLabel?: string;
  estimatedAmountBdtCrore: number;
  destinationCountry: string;
  sourcePoolBn?: string;
  channelMechanismBn?: string;
  methodologySummary: string;
  keyEntitiesExposed: string[];
  sourcesCitation: string[];
  linkedProjectSlugs?: string[];
}

function normalizeGrade(g?: string): EvidenceGrade {
  if (g === 'A' || g === 'B' || g === 'C' || g === 'D') return g;
  return EvidenceGrade.B;
}

function normalizeCategory(c?: string): AuditCategory {
  const valid = Object.values(AuditCategory) as string[];
  return c && valid.includes(c) ? (c as AuditCategory) : AuditCategory.MEGA_TRANSPORT;
}

async function main() {
  console.log('Seeding BD InfraAudit reports from Development_Audit_Converted.docx...');

  const adminEmail = (process.env.ADMIN_EMAIL?.trim() || 'admin@infraaudit.bd').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'AdminPass123!';
  const adminName = process.env.ADMIN_NAME?.trim() || 'Lead Audit Commissioner';
  const hashedAdminPassword = await bcrypt.hash(adminPassword, 12);

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      password: hashedAdminPassword,
      role: UserRole.admin,
      isDeleted: false,
      isEmailVerified: true,
    },
    create: {
      name: adminName,
      email: adminEmail,
      password: hashedAdminPassword,
      role: UserRole.admin,
      isEmailVerified: true,
    },
  });

  const citizenEmail = 'citizen@infraaudit.bd';
  const hashedCitizenPassword = await bcrypt.hash('CitizenPass123!', 12);
  const citizenUser = await prisma.user.upsert({
    where: { email: citizenEmail },
    update: { isEmailVerified: true },
    create: {
      name: 'Citizen Reviewer',
      email: citizenEmail,
      password: hashedCitizenPassword,
      role: UserRole.user,
      isEmailVerified: true,
    },
  });

  const jsonPath = path.join(__dirname, 'data/audit-projects.json');
  const projects: SeedProject[] = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));

  for (const proj of projects) {
    const projectData = {
      projectNumber: proj.projectNumber,
      slug: proj.slug,
      titleBn: proj.titleBn,
      titleEn: proj.titleEn,
      category: normalizeCategory(proj.category),
      executiveSummary: proj.executiveSummary,
      brutalVerdict: proj.brutalVerdict,
      overallGrade: normalizeGrade(proj.overallGrade),
      originalCostBdt: proj.originalCostBdt ?? 1000,
      revisedCostBdt: proj.revisedCostBdt ?? 1500,
      costIncreasePct: proj.costIncreasePct ?? 50,
      delayYears: proj.delayYears ?? 2,
      realUpvotes: proj.realUpvotes ?? 50,
      realDownvotes: proj.realDownvotes ?? 10,
    };

    const existingByNumber = await prisma.auditProject.findUnique({
      where: { projectNumber: projectData.projectNumber },
    });
    const existingBySlug = await prisma.auditProject.findUnique({
      where: { slug: projectData.slug },
    });

    if (existingBySlug && existingByNumber && existingBySlug.id !== existingByNumber.id) {
      await prisma.auditProject.delete({ where: { id: existingBySlug.id } });
    }

    const existing = existingByNumber || existingBySlug;

    const projectId = existing
      ? (
          await prisma.auditProject.update({
            where: { id: existing.id },
            data: projectData,
          })
        ).id
      : (
          await prisma.auditProject.create({
            data: projectData,
          })
        ).id;

    await prisma.auditDimension.deleteMany({ where: { projectId } });
    const cleanDims = (proj.dimensions || []).filter(
      (d) => d.topic?.trim() && d.findings?.trim(),
    );
    for (let i = 0; i < cleanDims.length; i++) {
      const d = cleanDims[i];
      await prisma.auditDimension.create({
        data: {
          projectId,
          index: i + 1,
          topic: d.topic.trim(),
          findings: d.findings.trim(),
          grade: normalizeGrade(d.grade),
        },
      });
    }

    await prisma.auditNarrative.deleteMany({ where: { projectId } });
    for (const n of proj.narratives || []) {
      await prisma.auditNarrative.create({
        data: {
          projectId,
          code: n.code,
          heading: n.heading,
          body: n.body,
        },
      });
    }

    await prisma.auditSourceRecord.deleteMany({ where: { projectId } });
    for (const s of proj.sources || []) {
      if (!s.citation?.trim()) continue;
      await prisma.auditSourceRecord.create({
        data: {
          projectId,
          citation: s.citation.trim(),
        },
      });
    }

    if (proj.projectNumber === 1) {
      await prisma.auditYoutubeVideo.deleteMany({ where: { projectId } });
      await prisma.auditYoutubeVideo.create({
        data: {
          projectId,
          submittedById: citizenUser.id,
          submitterName: 'citizen',
          youtubeUrl: 'https://www.youtube.com/watch?v=YE7VzlLtp-4',
          youtubeVideoId: 'YE7VzlLtp-4',
          title: 'পদ্মা সেতু প্রকল্প ও অবকাঠামো ব্যয় পর্যালোচনা',
          description: 'প্রকল্পের সময় ও ব্যয় কাঠামো নিয়ে তথ্যভিত্তিক আলোচনা।',
          status: YoutubeSuggestionStatus.APPROVED,
          reviewedById: adminUser.id,
          reviewedAt: new Date(),
        },
      });
      await prisma.auditYoutubeVideo.create({
        data: {
          projectId,
          submittedById: citizenUser.id,
          submitterName: 'citizen',
          youtubeUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
          youtubeVideoId: 'aqz-KE-bpKQ',
          title: 'নদী শাসন ও সেতু রক্ষণাবেক্ষণ নিয়ে প্রস্তাবিত ভিডিও',
          description: 'অ্যাডমিন অনুমোদনের অপেক্ষায় থাকা সাজেশন।',
          status: YoutubeSuggestionStatus.PENDING,
        },
      });
    }
  }

  const validProjectNumbers = projects.map((p) => p.projectNumber);
  await prisma.auditProject.deleteMany({
    where: { projectNumber: { notIn: validProjectNumbers } },
  });

  const capitalFlightPath = path.join(__dirname, 'data/capital-flight.json');
  if (fs.existsSync(capitalFlightPath)) {
    const cfRecords: SeedCapitalFlightRecord[] = JSON.parse(
      fs.readFileSync(capitalFlightPath, 'utf-8'),
    );
    const projectRows = await prisma.auditProject.findMany({
      where: { isDeleted: false },
      select: { id: true, slug: true },
    });
    const slugToId = new Map(projectRows.map((r) => [r.slug, r.id]));

    for (const rec of cfRecords) {
      const connectProjects = (rec.linkedProjectSlugs || [])
        .map((s) => slugToId.get(s))
        .filter((id): id is string => Boolean(id))
        .map((id) => ({ id }));

      await prisma.capitalFlightRecord.upsert({
        where: { slug: rec.slug },
        update: {
          recordType: rec.recordType,
          displayOrder: rec.displayOrder,
          titleBn: rec.titleBn,
          titleEn: rec.titleEn,
          sector: rec.sector,
          estimatedAmountUsdBillion: rec.estimatedAmountUsdBillion,
          amountRangeLabel: rec.amountRangeLabel || null,
          estimatedAmountBdtCrore: rec.estimatedAmountBdtCrore,
          destinationCountry: rec.destinationCountry,
          sourcePoolBn: rec.sourcePoolBn || null,
          channelMechanismBn: rec.channelMechanismBn || null,
          methodologySummary: rec.methodologySummary,
          keyEntitiesExposed: rec.keyEntitiesExposed || [],
          sourcesCitation: rec.sourcesCitation || [],
          isDeleted: false,
          linkedProjects: { set: connectProjects },
        },
        create: {
          slug: rec.slug,
          recordType: rec.recordType,
          displayOrder: rec.displayOrder,
          titleBn: rec.titleBn,
          titleEn: rec.titleEn,
          sector: rec.sector,
          estimatedAmountUsdBillion: rec.estimatedAmountUsdBillion,
          amountRangeLabel: rec.amountRangeLabel || null,
          estimatedAmountBdtCrore: rec.estimatedAmountBdtCrore,
          destinationCountry: rec.destinationCountry,
          sourcePoolBn: rec.sourcePoolBn || null,
          channelMechanismBn: rec.channelMechanismBn || null,
          methodologySummary: rec.methodologySummary,
          keyEntitiesExposed: rec.keyEntitiesExposed || [],
          sourcesCitation: rec.sourcesCitation || [],
          linkedProjects: { connect: connectProjects },
        },
      });
    }
    console.log(`Seeded ${cfRecords.length} capital flight records & cross-links.`);
  }

  console.log(`Seeded ${projects.length} reports cleanly from DOCX.`);
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
