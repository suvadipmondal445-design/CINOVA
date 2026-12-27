import { z } from "zod";

/**
 * Strict Zod schemas for CINOVA's deterministic, frontend-only verification engine.
 *
 * A structurally valid identifier does NOT prove registration. Only an exact
 * match against an imported, authoritative, fresh registry dataset can produce
 * VERIFIED (or INACTIVE for non-active legal statuses).
 */

export const VERIFICATION_STATUSES = [
  "VERIFIED",
  "CORROBORATED",
  "SECONDARY_SOURCE",
  "NOT_FOUND",
  "INVALID_FORMAT",
  "INACTIVE",
  "UNVERIFIED",
  "CONFLICT",
] as const;

export const VerificationStatusSchema = z.enum(VERIFICATION_STATUSES);
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;

export const IdentifierTypeSchema = z.enum(["CIN", "LLPIN", "UNKNOWN"]);
export type VerifiedIdentifierType = z.infer<typeof IdentifierTypeSchema>;

export const EntityTypeSchema = z.enum(["Company", "LLP"]);
export type RegistryEntityType = z.infer<typeof EntityTypeSchema>;

export const RegistryRecordSchema = z.object({
  /** Exact normalized lookup key (uppercase, spaces/hyphens removed, e.g. "AAB1234" or 21-char CIN). */
  identifier: z.string().min(7).max(21),
  /** Human-readable canonical form (e.g. "AAB-1234" for LLPIN, 21-char CIN for Company). */
  displayIdentifier: z.string().min(7).max(24),
  registeredName: z.string().trim().min(1).max(300),
  entityType: EntityTypeSchema,
  legalStatus: z.string().trim().min(1).max(120).nullable(),
  incorporationDate: z.string().trim().max(80).nullable(),
  registrationState: z.string().trim().max(120).nullable(),
  roc: z.string().trim().max(160).nullable(),
  source: z.string().trim().min(1).max(200),
  sourceRecordId: z.string().trim().max(120).nullable(),
  sourceUpdatedAt: z.string().trim().max(64).nullable(),
  datasetVersion: z.string().trim().min(1).max(100),
});
export type RegistryRecord = z.infer<typeof RegistryRecordSchema>;

export const RegistryMetadataSchema = z.object({
  datasetId: z.string().min(1).max(120),
  datasetName: z.string().trim().min(1).max(200),
  datasetVersion: z.string().trim().min(1).max(100),
  sourceName: z.string().trim().min(1).max(200),
  /** ISO date string (YYYY-MM-DD or full ISO) indicating when the source dataset was generated. */
  sourceUpdatedAt: z.string().trim().max(64).nullable(),
  /** ISO timestamp indicating when the user imported this dataset into the browser. */
  importedAt: z.string().min(1).max(64),
  recordCount: z.number().int().min(0),
  activeCount: z.number().int().min(0),
  inactiveCount: z.number().int().min(0),
  conflictCount: z.number().int().min(0),
  rejectedCount: z.number().int().min(0),
  /**
   * True only when the user declares this dataset is a complete snapshot of the
   * covered registry. When false, missing records return UNVERIFIED instead of NOT_FOUND.
   */
  isComplete: z.boolean(),
  fileName: z.string().trim().min(1).max(260),
  format: z.enum(["csv", "json", "zip"]),
  storageBackend: z.enum(["indexeddb", "memory"]),
});
export type RegistryMetadata = z.infer<typeof RegistryMetadataSchema>;

export const VerificationIssueSchema = z.object({
  segment: z.string(),
  code: z.string(),
  message: z.string(),
});

export const VerificationResultSchema = z.object({
  /** Original raw input string as provided by the user (preserved for auditing). */
  input: z.string(),
  /** Normalized exact lookup key (uppercase, spaces & hyphens removed; no char substitutions). */
  normalizedIdentifier: z.string(),
  identifierType: IdentifierTypeSchema,
  structurallyValid: z.boolean(),
  verificationStatus: VerificationStatusSchema,
  registeredName: z.string().nullable(),
  entityType: EntityTypeSchema.nullable(),
  legalStatus: z.string().nullable(),
  incorporationDate: z.string().nullable(),
  registrationState: z.string().nullable(),
  roc: z.string().nullable(),
  source: z.string().nullable(),
  sourceRecordId: z.string().nullable(),
  datasetVersion: z.string().nullable(),
  datasetUpdatedAt: z.string().nullable(),
  lastVerifiedAt: z.string().nullable(),
  message: z.string(),
  ambiguousCharacters: z.array(z.string()),
  conflictDetails: z.array(z.string()).optional(),
  issues: z.array(VerificationIssueSchema),
});
export type VerificationResult = z.infer<typeof VerificationResultSchema>;

/**
 * Schema for AI-assisted identifier extraction (e.g. from OCR or pasted text).
 * IMPORTANT: extraction_confidence is NEVER registration confidence!
 */
export const AiIdentifierExtractionSchema = z.object({
  extracted_identifier: z.string().trim().min(1).max(40),
  identifier_type: IdentifierTypeSchema,
  extraction_confidence: z.number().min(0).max(1),
  needs_manual_review: z.boolean(),
});
export type AiIdentifierExtraction = z.infer<typeof AiIdentifierExtractionSchema>;

/**
 * Schema for supplementary discovery records (e.g. Tavily/web findings).
 * These records are NEVER authoritative on their own unless from mca.gov.in / .gov.in.
 */
export const SupplementarySourceSchema = z.object({
  title: z.string().trim().min(1).max(300),
  url: z.string().url().max(1000),
  snippet: z.string().max(1200).optional(),
  authority: z.literal("supplementary"),
});
export type SupplementarySource = z.infer<typeof SupplementarySourceSchema>;

export const EvidenceAuthoritySchema = z.enum(["authoritative", "secondary-registry", "other"]);
export type EvidenceAuthority = z.infer<typeof EvidenceAuthoritySchema>;

export const ConfidenceLabelSchema = z.enum(["VERY HIGH", "HIGH", "MODERATE", "LOW", "INSUFFICIENT"]);
export type ConfidenceLabel = z.infer<typeof ConfidenceLabelSchema>;

export const CandidateRankingEntrySchema = z.object({
  name: z.string(),
  normalizedName: z.string(),
  rawResultCount: z.number().int().min(0),
  independentSourceCount: z.number().int().min(0),
  weightedEvidenceScore: z.number().min(0),
  confidenceShare: z.number().min(0).max(100),
  authoritativeSourceCount: z.number().int().min(0),
  freshestDate: z.string().nullable(),
  supportingSources: z.array(
    z.object({
      title: z.string(),
      url: z.string(),
      sourceName: z.string(),
      authority: EvidenceAuthoritySchema,
      weight: z.number().min(0),
    }),
  ),
});
export type CandidateRankingEntry = z.infer<typeof CandidateRankingEntrySchema>;

export const OtherNameVariantSchema = z.object({
  name: z.string(),
  kind: z.enum(["formatting-variant", "competing-candidate"]),
  independentSourceCount: z.number().int().min(0),
  explanation: z.string(),
});
export type OtherNameVariant = z.infer<typeof OtherNameVariantSchema>;

export const NameRankingSchema = z.object({
  primaryRegisteredName: z.string().nullable(),
  selectionMethod: z.literal("TAVILY_FREQUENCY_AND_WEIGHTED_EVIDENCE"),
  confidenceScore: z.number().min(0).max(100),
  confidenceLabel: ConfidenceLabelSchema,
  rawMatchingResultCount: z.number().int().min(0),
  independentSupportingSourceCount: z.number().int().min(0),
  candidateRanking: z.array(CandidateRankingEntrySchema),
  otherNamesFound: z.array(OtherNameVariantSchema),
  genuineConflict: z.boolean(),
  conflictExplanation: z.string().nullable(),
  selectionExplanation: z.string(),
});
export type NameRanking = z.infer<typeof NameRankingSchema>;

export const LiveEvidenceItemSchema = z.object({
  sourceName: z.string().trim().min(1).max(200),
  sourceUrl: z.string().url().max(1000),
  authority: EvidenceAuthoritySchema,
  exactIdentifier: z.string().min(7).max(24),
  entityName: z.string().trim().min(1).max(300).nullable(),
  rawNameVariant: z.string().trim().max(300).nullable().optional(),
  entityType: z.string().trim().max(80).nullable(),
  incorporationDate: z.string().trim().max(80).nullable(),
  registeredLocation: z.string().trim().max(240).nullable(),
  legalStatus: z.string().trim().max(120).nullable(),
  exactMatchingText: z.string().max(600),
  sourceDate: z.string().max(64).nullable(),
  ambiguousBulkData: z.boolean().optional(),
});
export type LiveEvidenceItem = z.infer<typeof LiveEvidenceItemSchema>;

export const EvidenceStatusLabelSchema = z.enum([
  "OFFICIAL VERIFIED",
  "CORROBORATED",
  "PARTIALLY VERIFIED",
  "CONFLICT",
  "UNVERIFIED",
  "NOT FOUND",
]);
export type EvidenceStatusLabel = z.infer<typeof EvidenceStatusLabelSchema>;

export const CompanyDetailsSchema = z.object({
  category: z.string().nullable(),
  subcategory: z.string().nullable(),
  class: z.string().nullable(),
  roc: z.string().nullable(),
  registrationNumber: z.string().nullable(),
  incorporationDate: z.string().nullable(),
  status: z.string().nullable(),
  authorizedCapital: z.string().nullable(),
  paidUpCapital: z.string().nullable(),
  registeredAddress: z.string().nullable(),
  state: z.string().nullable(),
  pinCode: z.string().nullable(),
  listingStatus: z.string().nullable(),
  lastFilingInfo: z.string().nullable(),
  directors: z.array(z.string()),
  designatedPartners: z.array(z.string()),
});
export type CompanyDetails = z.infer<typeof CompanyDetailsSchema>;

export const FieldEvidenceSchema = z.object({
  field: z.string(),
  value: z.string(),
  sourceTitle: z.string(),
  sourceUrl: z.string(),
  sourceType: z.string(),
  evidenceStatus: z.string(),
});
export type FieldEvidence = z.infer<typeof FieldEvidenceSchema>;

export const AnalysisSourceSchema = z.object({
  title: z.string(),
  url: z.string(),
  relevance: z.string(),
  sourceType: z.string(),
});
export type AnalysisSource = z.infer<typeof AnalysisSourceSchema>;

export const GroqCompanyAnalysisSchema = z.object({
  identifier: z.string(),
  identifierType: z.enum(["CIN", "LLPIN"]),
  formatValid: z.boolean(),
  entityFound: z.boolean(),
  registeredName: z.string().nullable(),
  companyDetails: CompanyDetailsSchema,
  evidenceStatus: EvidenceStatusLabelSchema,
  summary: z.string().nullable(),
  conflicts: z.array(z.string()),
  missingFields: z.array(z.string()),
  fieldEvidence: z.array(FieldEvidenceSchema),
  sources: z.array(AnalysisSourceSchema),
});
export type GroqCompanyAnalysis = z.infer<typeof GroqCompanyAnalysisSchema>;

export const LiveVerificationResultSchema = z.object({
  input: z.string(),
  identifier: z.string(),
  normalizedIdentifier: z.string(),
  identifierType: IdentifierTypeSchema,
  structurallyValid: z.boolean(),
  verificationStatus: VerificationStatusSchema,
  entityName: z.string().nullable(),
  entityType: z.string().nullable(),
  incorporationDate: z.string().nullable(),
  registeredLocation: z.string().nullable(),
  legalStatus: z.string().nullable(),
  summary: z.string().nullable(),
  discrepancyNote: z.string().nullable(),
  message: z.string(),
  queriesRun: z.array(z.string()),
  independentSourceCount: z.number().int().min(0),
  authoritativeSourceCount: z.number().int().min(0),
  evidence: z.array(LiveEvidenceItemSchema),
  nameRanking: NameRankingSchema.optional(),
  analysis: GroqCompanyAnalysisSchema.nullable().optional(),
  checkedAt: z.string(),
  mode: z.enum(["live-web", "api-route"]),
});
export type LiveVerificationResult = z.infer<typeof LiveVerificationResultSchema>;
