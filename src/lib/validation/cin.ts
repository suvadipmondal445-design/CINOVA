import { lookupStateCode } from "../../data/state-codes.js";
import { lookupCompanyCode } from "../../data/company-codes.js";
import { lookupIndustryCode } from "../../data/industry-codes.js";
import type { CinSegmentBreakdown, ValidationIssue } from "../../types/corporate";

export const CIN_LENGTH = 21;
export const MIN_INCORPORATION_YEAR = 1850;

export interface CinValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
  cin?: CinSegmentBreakdown;
}

export function getMaxIncorporationYear(now: Date = new Date()): number {
  return now.getFullYear();
}

function validateListingStatus(raw: string, issues: ValidationIssue[]) {
  if (raw === "L" || raw === "U") {
    return {
      raw,
      code: raw,
      label: raw === "L" ? "Listed" : "Unlisted",
      description:
        raw === "L"
          ? "Listed on one or more recognised Indian stock exchanges."
          : "Not listed on a recognised Indian stock exchange.",
      valid: true,
    };
  }
  issues.push({
    segment: "listingStatus",
    code: "invalid_listing_status",
    message: `Listing status must be L (listed) or U (unlisted); found "${raw || "nothing"}" at position 1.`,
  });
  return {
    raw,
    code: raw,
    label: "Unrecognised listing status",
    description: "Position 1 must be L (listed) or U (unlisted).",
    valid: false,
  };
}

function validateIndustryCode(raw: string, issues: ValidationIssue[]) {
  if (!/^\d{5}$/.test(raw)) {
    issues.push({
      segment: "industryCode",
      code: "invalid_industry_format",
      message: `Industry code must contain five digits (positions 2–6); found "${raw || "nothing"}".`,
    });
    return {
      raw,
      code: raw,
      divisionCode: raw.slice(0, 2),
      divisionLabel: null,
      label: null,
      matchedCurated: false,
      valid: false,
      note: "Positions 2–6 must be the five-digit National Industrial Classification (NIC) activity code selected at incorporation.",
    };
  }

  const lookup = lookupIndustryCode(raw);
  if (!lookup.divisionKnown) {
    issues.push({
      segment: "industryCode",
      code: "unknown_industry_division",
      message: `Unrecognised industry code "${raw}": the first two digits "${lookup.divisionCode}" do not match a known NIC division.`,
    });
  }

  return {
    raw,
    code: raw,
    divisionCode: lookup.divisionCode,
    divisionLabel: lookup.divisionLabel,
    label: lookup.label,
    matchedCurated: lookup.matchedCurated,
    valid: lookup.divisionKnown,
    note: lookup.divisionKnown
      ? "This is the NIC activity code recorded at incorporation. It may follow an older NIC version and does not describe the company's complete current business activity."
      : "No NIC division matches the first two digits of this code.",
  };
}

function validateStateCode(raw: string, issues: ValidationIssue[]) {
  if (!/^[A-Z]{2}$/.test(raw)) {
    issues.push({
      segment: "stateCode",
      code: "invalid_state_format",
      message: `State code must contain two letters (positions 7–8); found "${raw || "nothing"}".`,
    });
    return {
      raw,
      code: raw,
      state: null,
      canonicalCode: null,
      alias: false,
      valid: false,
    };
  }

  const lookup = lookupStateCode(raw);
  if (!lookup) {
    issues.push({
      segment: "stateCode",
      code: "unknown_state_code",
      message: `Unrecognised state code "${raw}". It is not in CINOVA's state/jurisdiction reference list.`,
    });
    return {
      raw,
      code: raw,
      state: null,
      canonicalCode: null,
      alias: false,
      valid: false,
    };
  }

  return {
    raw,
    code: raw,
    state: lookup.name,
    canonicalCode: lookup.canonicalCode,
    alias: lookup.alias,
    valid: true,
    note: lookup.note,
  };
}

function validateIncorporationYear(raw: string, issues: ValidationIssue[]) {
  const maxYear = getMaxIncorporationYear();
  if (!/^\d{4}$/.test(raw)) {
    issues.push({
      segment: "incorporationYear",
      code: "invalid_year_format",
      message: `Incorporation year must contain four digits (positions 9–12); found "${raw || "nothing"}".`,
    });
    return { raw, year: null, valid: false, description: "Must be a four-digit year." };
  }
  const year = Number(raw);
  if (year < MIN_INCORPORATION_YEAR || year > maxYear) {
    issues.push({
      segment: "incorporationYear",
      code: "invalid_year_range",
      message: `Invalid incorporation year "${raw}": the year must be between ${MIN_INCORPORATION_YEAR} and ${maxYear}.`,
    });
    return {
      raw,
      year,
      valid: false,
      description: `Year must be between ${MIN_INCORPORATION_YEAR} and ${maxYear}.`,
    };
  }
  return {
    raw,
    year,
    valid: true,
    description: `Company incorporated in ${year}.`,
  };
}

function validateOwnershipCode(raw: string, issues: ValidationIssue[]) {
  if (!/^[A-Z]{3}$/.test(raw)) {
    issues.push({
      segment: "ownershipCode",
      code: "invalid_ownership_format",
      message: `Ownership/company category code must contain three letters (positions 13–15); found "${raw || "nothing"}".`,
    });
    return { raw, code: raw, label: null, valid: false };
  }
  const entry = lookupCompanyCode(raw);
  if (!entry) {
    issues.push({
      segment: "ownershipCode",
      code: "unknown_ownership_code",
      message: `Unrecognised ownership/company category code "${raw}". It is not in CINOVA's category reference table.`,
    });
    return {
      raw,
      code: raw,
      label: null,
      valid: false,
      note: "MCA has not published one consolidated list of every code ever used.",
    };
  }
  return {
    raw,
    code: raw,
    label: entry.label,
    valid: true,
    note: [entry.description, entry.note].filter(Boolean).join(" "),
  };
}

function validateRegistrationNumber(raw: string, issues: ValidationIssue[]) {
  if (!/^\d{6}$/.test(raw)) {
    issues.push({
      segment: "registrationNumber",
      code: "invalid_registration_number",
      message: `Registration number must contain six digits (positions 16–21); found "${raw || "nothing"}".`,
    });
    return { raw, number: raw, valid: false };
  }
  return { raw, number: raw, valid: true };
}

/**
 * Validate a normalised CIN value segment by segment.
 *
 * Format-valid does not mean the company exists: this function checks the
 * documented 21-character structure only. Official MCA verification is separate.
 */
export function validateCin(normalized: string): CinValidationResult {
  const issues: ValidationIssue[] = [];

  if (normalized.length !== CIN_LENGTH) {
    issues.push({
      segment: "identifier",
      code: "invalid_cin_length",
      message: `CIN must contain exactly ${CIN_LENGTH} characters; found ${normalized.length}.`,
    });
    if (normalized.length > 0 && !/^[A-Z0-9]+$/.test(normalized)) {
      issues.push({
        segment: "identifier",
        code: "invalid_characters",
        message: "CIN can contain only letters A–Z and digits 0–9.",
      });
    }
    return { valid: false, issues };
  }

  if (!/^[A-Z0-9]{21}$/.test(normalized)) {
    issues.push({
      segment: "identifier",
      code: "invalid_characters",
      message: "CIN can contain only letters A–Z and digits 0–9. Remove spaces, hyphens or special characters.",
    });
  }

  const listingStatus = validateListingStatus(normalized.slice(0, 1), issues);
  const industryCode = validateIndustryCode(normalized.slice(1, 6), issues);
  const stateCode = validateStateCode(normalized.slice(6, 8), issues);
  const incorporationYear = validateIncorporationYear(normalized.slice(8, 12), issues);
  const ownershipCode = validateOwnershipCode(normalized.slice(12, 15), issues);
  const registrationNumber = validateRegistrationNumber(normalized.slice(15, 21), issues);

  const cin: CinSegmentBreakdown = {
    listingStatus,
    industryCode,
    stateCode,
    incorporationYear,
    ownershipCode,
    registrationNumber,
  };

  return { valid: issues.length === 0, issues, cin };
}
