export type EvidenceGrade = "A" | "B" | "C" | "D";

export type AuditCategory =
  | "MEGA_TRANSPORT"
  | "ENERGY_POWER"
  | "PORT_LOGISTICS"
  | "SOCIAL_SAFETY"
  | "EDUCATION_HEALTH"
  | "GOVERNANCE_LEGAL"
  | "SOVEREIGN_MACRO";

export type CommentCategory =
  | "TECHNICAL_ENGINEERING"
  | "FINANCIAL_AUDIT"
  | "ENVIRONMENT_CLIMATE"
  | "GOVERNANCE_POLITICAL";

export type YoutubeSuggestionStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface AuditDimension {
  id: string;
  index: number;
  topic: string;
  findings: string;
  grade: EvidenceGrade;
}

export interface AuditNarrative {
  id: string;
  code: string;
  heading: string;
  body: string;
}

export interface AuditSource {
  id: string;
  citation: string;
}

export interface AuditComment {
  id: string;
  userName: string;
  userRole: string;
  category: CommentCategory;
  content: string;
  upvotes: number;
  isPinned: boolean;
  createdAt: string;
}

export interface AuditYoutubeVideo {
  id: string;
  projectId: string;
  submitterName: string;
  youtubeUrl: string;
  youtubeVideoId: string;
  title: string;
  description?: string | null;
  status?: YoutubeSuggestionStatus;
  rejectionReason?: string | null;
  createdAt: string;
}

export interface AuditProjectListItem {
  id: string;
  projectNumber: number;
  slug: string;
  titleBn: string;
  titleEn: string;
  category: AuditCategory;
  executiveSummary: string;
  brutalVerdict: string;
  overallGrade: EvidenceGrade;
  originalCostBdt: string;
  revisedCostBdt: string;
  costIncreasePct: string;
  delayYears: string;
  viewCount: number;
  isCommentsLocked: boolean;
  commentsCount?: number;
  approvedYoutubeVideosCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuditChartProjectRow {
  projectNumber: number;
  slug: string;
  titleBn: string;
  titleEn: string;
  category: AuditCategory;
  overallGrade: EvidenceGrade;
  originalCostBdt: number;
  revisedCostBdt: number;
  costIncreasePct: number;
  delayYears: number;
}

export interface AuditCategoryBreakdownRow {
  category: AuditCategory;
  count: number;
  originalCostBdt: number;
  revisedCostBdt: number;
  avgCostIncreasePct: number;
  avgDelayYears: number;
}

export interface AuditGradeCount {
  grade: EvidenceGrade;
  count: number;
}

export interface AuditMacroSummary {
  totalReportBlocks: number;
  policyScopeCount: number;
  totalOriginalCostBdt: number;
  totalRevisedCostBdt: number;
  avgCostIncreasePct: number;
  avgDelayYears: number;
  gradeDistribution?: AuditGradeCount[];
  categoryBreakdown?: AuditCategoryBreakdownRow[];
  topOverruns?: AuditChartProjectRow[];
  topDelays?: AuditChartProjectRow[];
}

export type MoneyLaunderingSector =
  | "TRADE_MISINVOICING"
  | "BANKING_LOOT"
  | "CAPACITY_CHARGE_ENERGY"
  | "MEGA_PROJECT_PROCUREMENT"
  | "HUNDI_CURB_DIGITAL";

export type CapitalFlightRecordType = "SECTOR_CHANNEL" | "ENTITY_DOSSIER";

export interface CapitalFlightLinkedProject {
  id: string;
  projectNumber: number;
  slug: string;
  titleBn: string;
  titleEn?: string;
  overallGrade?: EvidenceGrade;
}

export interface CapitalFlightRecordItem {
  id: string;
  slug: string;
  recordType: CapitalFlightRecordType;
  displayOrder: number;
  titleBn: string;
  titleEn: string;
  sector: MoneyLaunderingSector;
  estimatedAmountUsdBillion: number;
  amountRangeLabel?: string | null;
  estimatedAmountBdtCrore: number;
  destinationCountry: string;
  sourcePoolBn?: string | null;
  channelMechanismBn?: string | null;
  methodologySummary: string;
  keyEntitiesExposed: string[];
  sourcesCitation: string[];
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
  linkedProjects?: CapitalFlightLinkedProject[];
}

export interface CapitalFlightSectorBreakdown {
  id: string;
  slug: string;
  sector: MoneyLaunderingSector;
  titleBn: string;
  titleEn: string;
  estimatedAmountUsdBillion: number;
  amountRangeLabel?: string | null;
  estimatedAmountBdtCrore: number;
  sharePct: number;
  sourcePoolBn?: string | null;
  channelMechanismBn?: string | null;
  destinationCountry: string;
}

export interface CapitalFlightDashboardData {
  summary: {
    totalEstimatedUsdBillion: number;
    totalEstimatedBdtCrore: number;
    timeSpan: string;
    sectorChannelCount: number;
    entityDossierCount: number;
    destinationCount: number;
  };
  sectorBreakdown: CapitalFlightSectorBreakdown[];
  sectorChannels: CapitalFlightRecordItem[];
  entityDossiers: CapitalFlightRecordItem[];
  destinations: Array<{
    country: string;
    countryBn: string;
    vehiclesBn: string;
    rank: number;
  }>;
  officialSources: Array<{
    id: string;
    title: string;
    subtitle: string;
    authors: string;
    scope: string;
  }>;
}

export interface AuditProjectDetail extends AuditProjectListItem {
  matrixDimensions: AuditDimension[];
  narratives: AuditNarrative[];
  evidenceSources: AuditSource[];
  comments: AuditComment[];
  youtubeVideos: AuditYoutubeVideo[];
  capitalFlightLinks?: Array<{
    id: string;
    slug: string;
    recordType: CapitalFlightRecordType;
    titleBn: string;
    titleEn: string;
    sector: MoneyLaunderingSector;
    estimatedAmountUsdBillion: number;
    amountRangeLabel?: string | null;
    estimatedAmountBdtCrore: number;
    destinationCountry: string;
    channelMechanismBn?: string | null;
  }>;
}

export interface AdminAuditProjectItem {
  id: string;
  projectNumber: number;
  slug: string;
  titleBn: string;
  titleEn: string;
  category: AuditCategory;
  overallGrade: EvidenceGrade;
  originalCostBdt: string;
  revisedCostBdt: string;
  costIncreasePct: string;
  delayYears: string;
  viewCount: number;
  isCommentsLocked: boolean;
  isFeatured: boolean;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: {
    matrixDimensions: number;
    comments: number;
    youtubeVideos: number;
  };
}

export interface AdminAuditProjectDetail extends AdminAuditProjectItem {
  executiveSummary: string;
  brutalVerdict: string;
  matrixDimensions: AuditDimension[];
  narratives: AuditNarrative[];
  evidenceSources: AuditSource[];
}
