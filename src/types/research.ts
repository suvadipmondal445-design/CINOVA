import type { DecodedIdentifier } from "./corporate";
import type { LiveVerificationResult } from "../lib/verification/schemas";

export type ResearchMode = "web" | "supplied" | "none";

export type SourceKind =
  | "mca"
  | "annual-report"
  | "company-website"
  | "stock-exchange"
  | "financial-news"
  | "company-database"
  | "user-document"
  | "other";

export interface ResearchSource {
  id: string;
  title: string;
  url: string | null;
  publisher: string | null;
  date: string | null;
  kind: SourceKind;
  accessedAt: string;
  origin: "web" | "user";
  favicon?: string | null;
}

export interface EvidenceChunk {
  id: string;
  sourceId: string | null;
  section: string;
  title: string;
  text: string;
  url?: string | null;
  date?: string | null;
}

export interface CompanyIdentity {
  name: string | null;
  cin: string | null;
  llpin: string | null;
  incorporationDate: string | null;
  listingStatus: string | null;
  state: string | null;
  category: string | null;
  roc: string | null;
  companyStatus: string | null;
  registeredAddress: string | null;
  website: string | null;
  industry: string | null;
}

export interface HistoryEvent {
  period: string;
  title: string;
  description: string;
  sourceIds: string[];
}

export interface FinancialYear {
  period: string;
  revenue: string | null;
  profit: string | null;
  basis: string | null;
  note: string | null;
  sourceIds: string[];
}

export type FinancialMetric = "revenue" | "profit";

export interface FinancialPoint {
  period: string;
  metric: FinancialMetric;
  /** Numeric value as reported in the source, expressed in `unit`. */
  value: number;
  unit: string;
  basis: "standalone" | "consolidated" | "not specified";
  sourceIds: string[];
}

export interface Financials {
  summary: string | null;
  years: FinancialYear[];
  series: FinancialPoint[];
  dataNote: string | null;
}

export interface Director {
  name: string;
  role: string | null;
  period: string | null;
  sourceIds: string[];
}

export interface Filing {
  date: string | null;
  title: string;
  description: string;
  sourceIds: string[];
}

export interface Development {
  date: string | null;
  title: string;
  description: string;
  sourceIds: string[];
}

export interface Risk {
  title: string;
  description: string;
  basis: "evidence" | "interpretation";
  sourceIds: string[];
}

export interface Verification {
  structuralValidation: string;
  mcaVerification: string;
  dataStatus: string;
}

export interface CompanyResearch {
  id: string;
  generatedAt: string;
  researchDate: string;
  query: string;
  mode: ResearchMode;
  aiAvailable: boolean;
  aiModel: string | null;
  identity: CompanyIdentity;
  decode: DecodedIdentifier | null;
  overview: string | null;
  whatItDoes: string | null;
  businessActivities: string[];
  productsAndServices: string[];
  industry: string | null;
  businessModel: string | null;
  history: HistoryEvent[];
  financials: Financials;
  directors: Director[];
  filings: Filing[];
  developments: Development[];
  risks: Risk[];
  observations: string[];
  sources: ResearchSource[];
  evidenceChunks: EvidenceChunk[];
  /** Raw text supplied by the user, kept for transparent fallback display. */
  suppliedText: string | null;
  limitations: string[];
  notices: string[];
  verification: Verification;
}

export type ApiErrorCode =
  | "bad_request"
  | "not_found"
  | "method_not_allowed"
  | "ai_unavailable"
  | "rate_limited"
  | "timeout"
  | "upstream_error"
  | "invalid_response"
  | "internal_error";

export interface ApiErrorBody {
  ok: false;
  error: {
    code: ApiErrorCode;
    message: string;
  };
}

export interface OfficialLink {
  label: string;
  url: string;
}

export interface ResearchResponse {
  ok: true;
  report: CompanyResearch;
  notice: string | null;
}

export interface CompanyResponse {
  ok: true;
  aiAvailable: boolean;
  decoded: DecodedIdentifier | null;
  identity: CompanyIdentity;
  sources: ResearchSource[];
  officialLinks: OfficialLink[];
  notice: string | null;
  liveVerification?: LiveVerificationResult | null;
}
