import type { CompanyResponse } from "../../types/research";
import { resolveCompanyIdentity } from "../../lib/research/api-client";
import { decodeIdentifier } from "../../lib/validation/decode";
import { normalizeStrictIdentifier, toValidatorLlpinInput } from "../../lib/verification/normalize";
import { readBrowserApiKeys, runLiveWebVerification } from "../../lib/verification/live-web";

const MCA_MASTER_DATA_URL = "https://www.mca.gov.in/content/mca/global/en/mca/master-data.html";

const responseCache = new Map<string, CompanyResponse>();
const inFlight = new Map<string, Promise<CompanyResponse>>();

function normalizeLookupKey(raw: string): { key: string; display: string; valid: boolean; type: "CIN" | "LLPIN" | "UNKNOWN" } {
  const norm = normalizeStrictIdentifier(raw);
  const decoded = decodeIdentifier(toValidatorLlpinInput(norm.validatorInput, norm.normalizedIdentifier), 1);
  const valid = decoded.valid && (decoded.type === "CIN" || decoded.type === "LLPIN");
  return {
    key: `${decoded.type}:${norm.normalizedIdentifier}`,
    display: decoded.valid && decoded.llpin ? decoded.llpin.formatted : norm.normalizedIdentifier,
    valid,
    type: decoded.type,
  };
}

function responseMatchesIdentifier(data: CompanyResponse, normalizedNoSep: string): boolean {
  if (data.liveVerification) {
    return data.liveVerification.normalizedIdentifier.toUpperCase().replace(/[\s\-]+/g, "") === normalizedNoSep;
  }
  const idCin = data.identity.cin?.toUpperCase().replace(/[\s\-]+/g, "");
  const idLlpin = data.identity.llpin?.toUpperCase().replace(/[\s\-]+/g, "");
  if (idCin && idCin !== normalizedNoSep) return false;
  if (idLlpin && idLlpin !== normalizedNoSep) return false;
  return true;
}

export function getCachedCompanyLookup(identifier: string): CompanyResponse | undefined {
  const info = normalizeLookupKey(identifier);
  // STRICT GATE: never return a cached company name for an invalid identifier!
  if (!info.valid) return undefined;
  const cached = responseCache.get(info.key);
  if (!cached) return undefined;
  const normNoSep = normalizeStrictIdentifier(identifier).normalizedIdentifier;
  return responseMatchesIdentifier(cached, normNoSep) ? cached : undefined;
}

/**
 * Shared deduplicated live company verification lookup used by BOTH:
 * - useDecoder() (Process B, launched immediately in parallel for VALID identifiers only)
 * - ResultCard() (displays result immediately or handles on-demand re-verify)
 *
 * Strictly keyed by `<type>:<normalizedIdentifier>` and refuses to search or cache invalid identifiers.
 */
export function fetchCompanyLookupCached(identifier: string, force = false): Promise<CompanyResponse> {
  const info = normalizeLookupKey(identifier);
  const normNoSep = normalizeStrictIdentifier(identifier).normalizedIdentifier;

  if (!info.valid) {
    return Promise.resolve({
      ok: true,
      aiAvailable: false,
      decoded: null,
      identity: {
        name: null,
        cin: null,
        llpin: null,
        incorporationDate: null,
        listingStatus: null,
        state: null,
        category: null,
        roc: null,
        companyStatus: null,
        registeredAddress: null,
        website: null,
        industry: null,
      },
      sources: [],
      officialLinks: [{ label: "MCA master data", url: MCA_MASTER_DATA_URL }],
      notice: "Not searched — identifier failed validation.",
    });
  }

  if (!force) {
    const cached = getCachedCompanyLookup(identifier);
    if (cached) return Promise.resolve(cached);
    const pending = inFlight.get(info.key);
    if (pending) return pending;
  }

  const { tavilyKey, groqKey } = readBrowserApiKeys();
  const request: Promise<CompanyResponse> = (
    tavilyKey
      ? runLiveWebVerification(info.display, {
          tavilyApiKey: tavilyKey,
          groqApiKey: groqKey || undefined,
          mode: "live-web",
        }).then((live): CompanyResponse => ({
          ok: true,
          aiAvailable: Boolean(groqKey),
          decoded: null,
          identity: {
            name: live.verificationStatus === "INVALID_FORMAT" ? null : live.entityName,
            cin: live.identifierType === "CIN" ? live.normalizedIdentifier : null,
            llpin: live.identifierType === "LLPIN" ? live.identifier : null,
            incorporationDate: live.verificationStatus === "INVALID_FORMAT" ? null : live.incorporationDate,
            listingStatus: null,
            state: null,
            category: null,
            roc: null,
            companyStatus: live.verificationStatus === "INVALID_FORMAT" ? null : live.legalStatus,
            registeredAddress: live.verificationStatus === "INVALID_FORMAT" ? null : live.registeredLocation,
            website: null,
            industry: null,
          },
          sources: live.verificationStatus === "INVALID_FORMAT"
            ? []
            : live.evidence.map((e, i) => ({
                id: `S${i + 1}`,
                title: e.entityName ? `${e.entityName} — ${e.sourceName}` : e.sourceName,
                url: e.sourceUrl,
                publisher: e.sourceName,
                date: e.sourceDate,
                kind: e.authority === "authoritative" ? "mca" : e.authority === "secondary-registry" ? "company-database" : "other",
                accessedAt: live.checkedAt.slice(0, 10),
                origin: "web",
              })),
          officialLinks: [{ label: "MCA master data", url: MCA_MASTER_DATA_URL }],
          notice: live.message,
          liveVerification: live,
        }))
      : resolveCompanyIdentity({ identifier: info.display })
  )
    .then((data) => {
      // Only cache valid, identifier-matched results — never leak stale or invalid identities!
      if (data.liveVerification?.verificationStatus !== "INVALID_FORMAT" && responseMatchesIdentifier(data, normNoSep)) {
        responseCache.set(info.key, data);
      }
      return data;
    })
    .finally(() => {
      inFlight.delete(info.key);
    });

  inFlight.set(info.key, request);
  return request;
}
