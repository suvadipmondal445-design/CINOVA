/**
 * State and jurisdiction codes used in the 7th–8th characters of an Indian CIN.
 *
 * Sources:
 *  - MCA master-data references and CIN format guides (see README "Research sources").
 *  - Codes used in real CINs issued by the Registrar of Companies (RoCs).
 *
 * Notes on historical / changed codes:
 *  - MCA's long-standing list uses CT (Chhattisgarh), OR (Odisha), TG (Telangana)
 *    and UR (Uttarakhand). Newer references also use CG, OD, TS and UT.
 *  - Since the ROC reorganisation of 16 February 2026, CINs may carry additional
 *    registrar-jurisdiction codes such as DC, MR, ME, UW and WR.
 *  - Aliases are accepted by CINOVA but flagged in the result so the user knows
 *    which code is the canonical one in MCA's classic list.
 */

export interface StateCodeEntry {
  code: string;
  name: string;
  /** Alternative codes reported for the same State/UT or registrar jurisdiction. */
  aliases?: string[];
  note?: string;
}

export const STATE_CODES: readonly StateCodeEntry[] = [
  { code: "AN", name: "Andaman and Nicobar Islands" },
  { code: "AP", name: "Andhra Pradesh" },
  { code: "AR", name: "Arunachal Pradesh" },
  { code: "AS", name: "Assam" },
  { code: "BR", name: "Bihar" },
  { code: "CH", name: "Chandigarh" },
  { code: "CT", name: "Chhattisgarh", aliases: ["CG"], note: "MCA's classic list uses CT; CG is a newer alternative." },
  { code: "DD", name: "Daman and Diu", note: "Union Territory; UT administration is now merged with Dadra and Nagar Haveli and Daman and Diu, but DD remains in historical CINs." },
  { code: "DL", name: "Delhi" },
  { code: "DN", name: "Dadra and Nagar Haveli", note: "Union Territory; DN remains the code in historical CINs." },
  { code: "GA", name: "Goa" },
  { code: "GJ", name: "Gujarat" },
  { code: "HP", name: "Himachal Pradesh" },
  { code: "HR", name: "Haryana" },
  { code: "JH", name: "Jharkhand" },
  { code: "JK", name: "Jammu and Kashmir" },
  { code: "KA", name: "Karnataka" },
  { code: "KL", name: "Kerala" },
  { code: "LD", name: "Lakshadweep" },
  { code: "MH", name: "Maharashtra" },
  { code: "ML", name: "Meghalaya" },
  { code: "MN", name: "Manipur" },
  { code: "MP", name: "Madhya Pradesh" },
  { code: "MZ", name: "Mizoram" },
  { code: "NL", name: "Nagaland" },
  { code: "OR", name: "Odisha", aliases: ["OD"], note: "MCA's classic list uses OR; OD is a newer alternative." },
  { code: "PB", name: "Punjab" },
  { code: "PY", name: "Puducherry" },
  { code: "RJ", name: "Rajasthan" },
  { code: "SK", name: "Sikkim" },
  { code: "TG", name: "Telangana", aliases: ["TS"], note: "MCA's classic list uses TG; TS is a newer alternative reported from 2023." },
  { code: "TN", name: "Tamil Nadu" },
  { code: "TR", name: "Tripura" },
  { code: "UP", name: "Uttar Pradesh" },
  { code: "UR", name: "Uttarakhand", aliases: ["UT"], note: "MCA's classic list uses UR; UT is a newer alternative reported from 2023." },
  { code: "WB", name: "West Bengal" },
  // Additional registrar-jurisdiction codes reported for CINs issued after the February 2026 ROC reorganisation.
  { code: "DC", name: "Delhi (ROC Delhi-II jurisdiction)", note: "Registrar-jurisdiction code reported for CINs issued on or after 16 February 2026." },
  { code: "MR", name: "Maharashtra (ROC Mumbai-II jurisdiction)", note: "Registrar-jurisdiction code reported for CINs issued on or after 16 February 2026." },
  { code: "ME", name: "Maharashtra (ROC Nagpur jurisdiction)", note: "Registrar-jurisdiction code reported for CINs issued on or after 16 February 2026." },
  { code: "UW", name: "Uttar Pradesh (ROC Uttar Pradesh-II jurisdiction)", note: "Registrar-jurisdiction code reported for CINs issued on or after 16 February 2026." },
  { code: "WR", name: "West Bengal (ROC Kolkata-II jurisdiction)", note: "Registrar-jurisdiction code reported for CINs issued on or after 16 February 2026." },
] as const;

export interface StateLookupResult {
  code: string;
  name: string;
  canonicalCode: string;
  alias: boolean;
  note?: string;
}

function buildLookup(): Record<string, StateLookupResult> {
  const map: Record<string, StateLookupResult> = {};
  for (const entry of STATE_CODES) {
    map[entry.code] = {
      code: entry.code,
      name: entry.name,
      canonicalCode: entry.code,
      alias: false,
      note: entry.note,
    };
    for (const alias of entry.aliases ?? []) {
      map[alias] = {
        code: alias,
        name: entry.name,
        canonicalCode: entry.code,
        alias: true,
        note: `Accepted alternative code. MCA's classic CIN list uses ${entry.code}.`,
      };
    }
  }
  return map;
}

export const STATE_CODE_LOOKUP: Readonly<Record<string, StateLookupResult>> = buildLookup();

/** Look up a two-letter state/jurisdiction code. Input must already be upper-case. */
export function lookupStateCode(code: string): StateLookupResult | null {
  return STATE_CODE_LOOKUP[code] ?? null;
}
