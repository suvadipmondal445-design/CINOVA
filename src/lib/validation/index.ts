export { normalizeIdentifier, splitInputLines, countInputIdentifiers, cleanQueryText } from "./normalize.js";
export { detectIdentifierType, looksLikeIdentifier } from "./detect.js";
export { validateCin, CIN_LENGTH, MIN_INCORPORATION_YEAR, getMaxIncorporationYear } from "./cin.js";
export { validateLlpin, LLPIN_PATTERN, LLPIN_LENGTH } from "./llpin.js";
export {
  decodeIdentifier,
  decodeBatch,
  summarizeResults,
  MAX_BATCH_IDENTIFIERS,
  DEFAULT_CHUNK_SIZE,
} from "./decode.js";
export {
  resultToText,
  batchToText,
  batchToCsv,
  sanitizeFilename,
  isoDateStamp,
  formatDateTime,
  FORMAT_DISCLAIMER,
  CSV_HEADERS,
} from "./format.js";

export { STATE_CODES, STATE_CODE_LOOKUP, lookupStateCode } from "../../data/state-codes.js";
export { COMPANY_CODES, lookupCompanyCode } from "../../data/company-codes.js";
export { NIC_DIVISIONS, NIC_SUBCLASSES, lookupIndustryCode } from "../../data/industry-codes.js";
