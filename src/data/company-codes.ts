/**
 * Three-letter ownership / company-category codes used in positions 13–15 of a CIN.
 *
 * Sources: MCA master-data references, CIN format guides and company-registry
 * documentation (see README "Research sources").
 *
 * Important: MCA has not published one single consolidated table of every code
 * ever used. The list below covers the codes reported in current and historical
 * references. Rare or newly introduced codes may exist; CINOVA flags any code
 * that is not in this table as unrecognised rather than guessing its meaning.
 */

export interface CompanyCodeEntry {
  code: string;
  label: string;
  description: string;
  note?: string;
}

export const COMPANY_CODES: readonly CompanyCodeEntry[] = [
  {
    code: "PLC",
    label: "Public Limited Company",
    description: "A company limited by shares that is public. Its CIN starts with L if listed on a recognised stock exchange, otherwise U.",
  },
  {
    code: "PTC",
    label: "Private Limited Company",
    description: "A company limited by shares that is private. Most Indian companies use this code.",
  },
  {
    code: "OPC",
    label: "One Person Company",
    description: "A single-member company introduced by the Companies Act, 2013.",
  },
  {
    code: "NPL",
    label: "Not-for-Profit Company (Section 8)",
    description: "A licensed not-for-profit company under Section 8 of the Companies Act, 2013 (earlier Section 25 of the Companies Act, 1956).",
  },
  {
    code: "FTC",
    label: "Subsidiary of a Foreign Company (Private)",
    description: "A private company that is a subsidiary of a foreign company.",
  },
  {
    code: "FLC",
    label: "Financial Lease Company (Public)",
    description: "Commonly read as a public company of the financial-lease category. Sources differ on the expanded form; treat as an indicative label.",
    note: "Commonly reported reading; not confirmed from a single MCA document.",
  },
  {
    code: "GOI",
    label: "Government Company (Central Government)",
    description: "A company in which the Central Government holds the prescribed shareholding.",
  },
  {
    code: "SGC",
    label: "Government Company (State Government)",
    description: "A company in which a State Government holds the prescribed shareholding.",
  },
  {
    code: "GAP",
    label: "Guarantee and Association Company (Public)",
    description: "Commonly read as a public company limited by guarantee / association.",
    note: "Commonly reported reading; not confirmed from a single MCA document.",
  },
  {
    code: "GAT",
    label: "Guarantee and Association Company (Private)",
    description: "Commonly read as a private company limited by guarantee / association.",
    note: "Commonly reported reading; not confirmed from a single MCA document.",
  },
  {
    code: "ULL",
    label: "Unlimited Liability Company (Public)",
    description: "A public company with unlimited liability for its members.",
  },
  {
    code: "ULT",
    label: "Unlimited Liability Company (Private)",
    description: "A private company with unlimited liability for its members.",
  },
  {
    code: "PLN",
    label: "Public Nidhi Company",
    description: "Reported code for a public Nidhi company notified under Section 406 of the Companies Act, 2013.",
    note: "Reported for public Nidhi companies; other sources note that Nidhi companies may also carry PLC or PTC.",
  },
] as const;

const COMPANY_CODE_LOOKUP: Readonly<Record<string, CompanyCodeEntry>> = Object.fromEntries(
  COMPANY_CODES.map((entry) => [entry.code, entry]),
);

export function lookupCompanyCode(code: string): CompanyCodeEntry | null {
  return COMPANY_CODE_LOOKUP[code] ?? null;
}
