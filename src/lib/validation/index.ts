export { normalizeIdentifier, splitInputLines, countInputIdentifiers, cleanQueryText } from "./normalize";
export { detectIdentifierType, looksLikeIdentifier } from "./detect";
export { validateCin, CIN_LENGTH, MIN_INCORPORATION_YEAR, getMaxIncorporationYear } from "./cin";
export { validateLlpin, LLPIN_PATTERN, LLPIN_LENGTH } from "./llpin";
export {
  decodeIdentifier,
  decodeBatch,
  summarizeResults,
  MAX_BATCH_IDENTIFIERS,
  DEFAULT_CHUNK_SIZE,
} from "./decode";
export {
  resultToText,
  batchToText,
  batchToCsv,
  sanitizeFilename,
  isoDateStamp,
  formatDateTime,
  FORMAT_DISCLAIMER,
  CSV_HEADERS,
} from "./format";

export { STATE_CODES, STATE_CODE_LOOKUP, lookupStateCode } from "../../data/state-codes";
export { COMPANY_CODES, lookupCompanyCode } from "../../data/company-codes";
export { NIC_DIVISIONS, NIC_SUBCLASSES, lookupIndustryCode } from "../../data/industry-codes";
