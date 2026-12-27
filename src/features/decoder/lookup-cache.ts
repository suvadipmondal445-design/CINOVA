import type { CompanyResponse } from "../../types/research";
import { resolveCompanyIdentity } from "../../lib/research/api-client";
import { readBrowserApiKeys, runLiveWebVerification } from "../../lib/verification/live-web";

const MCA_MASTER_DATA_URL = "https://www.mca.gov.in/content/mca/global/en/mca/master-data.html";

const responseCache = new Map<string, CompanyResponse>();
const inFlight = new Map<string, Promise<CompanyResponse>>();

function normalizeLookupKey(raw: string): string {
  return raw.trim().toUpperCase();
}

export function getCachedCompanyLookup(identifier: string): CompanyResponse | undefined {
  return responseCache.get(normalizeLookupKey(identifier));
}

/**
 * Shared deduplicated live company verification lookup used by BOTH:
 * - useDecoder() (Process B, launched immediately in parallel with format validation)
 * - ResultCard() (displays result immediately or handles on-demand re-verify)
 *
 * Prevents duplicate API calls for repeated identifiers inside a batch or re-renders.
 */
export function fetchCompanyLookupCached(identifier: string, force = false): Promise<CompanyResponse> {
  const key = normalizeLookupKey(identifier);
  if (!force) {
    const cached = responseCache.get(key);
    if (cached) return Promise.resolve(cached);
    const pending = inFlight.get(key);
    if (pending) return pending;
  }

  const { tavilyKey, groqKey } = readBrowserApiKeys();
  const request: Promise<CompanyResponse> = (
    tavilyKey
      ? runLiveWebVerification(key, {
          tavilyApiKey: tavilyKey,
          groqApiKey: groqKey || undefined,
          mode: "live-web",
        }).then((live): CompanyResponse => ({
          ok: true,
          aiAvailable: Boolean(groqKey),
          decoded: null,
          identity: {
            name: live.entityName,
            cin: live.identifierType === "CIN" ? live.normalizedIdentifier : null,
            llpin: live.identifierType === "LLPIN" ? live.identifier : null,
            incorporationDate: live.incorporationDate,
            listingStatus: null,
            state: null,
            category: null,
            roc: null,
            companyStatus: live.legalStatus,
            registeredAddress: live.registeredLocation,
            website: null,
            industry: null,
          },
          sources: live.evidence.map((e, i) => ({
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
      : resolveCompanyIdentity({ identifier: key })
  )
    .then((data) => {
      responseCache.set(key, data);
      return data;
    })
    .finally(() => {
      inFlight.delete(key);
    });

  inFlight.set(key, request);
  return request;
}
