/**
 * Industry codes used in positions 2–6 of a CIN.
 *
 * The five digits are an activity code from the National Industrial
 * Classification (NIC) selected at the time of incorporation (SPICe+ / eForms).
 * Older CINs may follow older NIC bases (NIC-1987, NIC-1998, NIC-2004) while
 * newer CINs follow NIC-2008 sub-classes. The five-digit code therefore
 * describes the activity recorded at incorporation — not the company's complete
 * current business activity.
 *
 * Reference data:
 *  - NIC 2-digit divisions (NIC-2008 structure, broadly aligned across versions)
 *  - A curated subset of frequently seen 5-digit sub-classes.
 *
 * Any five-digit code whose first two digits map to a valid division is
 * accepted structurally; the more specific label appears when the sub-class is
 * in the curated table.
 */

export interface NicDivision {
  code: string;
  label: string;
}

export const NIC_DIVISIONS: readonly NicDivision[] = [
  { code: "01", label: "Crop and animal production, hunting and related service activities" },
  { code: "02", label: "Forestry and logging" },
  { code: "03", label: "Fishing and aquaculture" },
  { code: "05", label: "Mining of coal and lignite" },
  { code: "06", label: "Extraction of crude petroleum and natural gas" },
  { code: "07", label: "Mining of metal ores" },
  { code: "08", label: "Other mining and quarrying" },
  { code: "09", label: "Mining support service activities" },
  { code: "10", label: "Manufacture of food products" },
  { code: "11", label: "Manufacture of beverages" },
  { code: "12", label: "Manufacture of tobacco products" },
  { code: "13", label: "Manufacture of textiles" },
  { code: "14", label: "Manufacture of wearing apparel" },
  { code: "15", label: "Manufacture of leather and related products" },
  { code: "16", label: "Manufacture of wood and wood products, except furniture" },
  { code: "17", label: "Manufacture of paper and paper products" },
  { code: "18", label: "Printing and reproduction of recorded media" },
  { code: "19", label: "Manufacture of coke and refined petroleum products" },
  { code: "20", label: "Manufacture of chemicals and chemical products" },
  { code: "21", label: "Manufacture of pharmaceuticals, medicinal chemical and botanical products" },
  { code: "22", label: "Manufacture of rubber and plastics products" },
  { code: "23", label: "Manufacture of other non-metallic mineral products" },
  { code: "24", label: "Manufacture of basic metals" },
  { code: "25", label: "Manufacture of fabricated metal products, except machinery and equipment" },
  { code: "26", label: "Manufacture of computer, electronic and optical products" },
  { code: "27", label: "Manufacture of electrical equipment" },
  { code: "28", label: "Manufacture of machinery and equipment n.e.c." },
  { code: "29", label: "Manufacture of motor vehicles, trailers and semi-trailers" },
  { code: "30", label: "Manufacture of other transport equipment" },
  { code: "31", label: "Manufacture of furniture" },
  { code: "32", label: "Other manufacturing" },
  { code: "33", label: "Repair and installation of machinery and equipment" },
  { code: "35", label: "Electricity, gas, steam and air conditioning supply" },
  { code: "36", label: "Water collection, treatment and supply" },
  { code: "37", label: "Sewerage" },
  { code: "38", label: "Waste collection, treatment and disposal activities; materials recovery" },
  { code: "39", label: "Remediation activities and other waste management services" },
  { code: "41", label: "Construction of buildings" },
  { code: "42", label: "Civil engineering" },
  { code: "43", label: "Specialized construction activities" },
  { code: "45", label: "Wholesale and retail trade and repair of motor vehicles and motorcycles" },
  { code: "46", label: "Wholesale trade, except of motor vehicles and motorcycles" },
  { code: "47", label: "Retail trade, except of motor vehicles and motorcycles" },
  { code: "49", label: "Land transport and transport via pipelines" },
  { code: "50", label: "Water transport" },
  { code: "51", label: "Air transport" },
  { code: "52", label: "Warehousing and support activities for transportation" },
  { code: "53", label: "Postal and courier activities" },
  { code: "55", label: "Accommodation" },
  { code: "56", label: "Food and beverage service activities" },
  { code: "58", label: "Publishing activities" },
  { code: "59", label: "Motion picture, video, television and music publishing activities" },
  { code: "60", label: "Programming and broadcasting activities" },
  { code: "61", label: "Telecommunications" },
  { code: "62", label: "Computer programming, consultancy and related activities" },
  { code: "63", label: "Information service activities" },
  { code: "64", label: "Financial service activities, except insurance and pension funding" },
  { code: "65", label: "Insurance, reinsurance and pension funding" },
  { code: "66", label: "Activities auxiliary to financial service and insurance activities" },
  { code: "68", label: "Real estate activities" },
  { code: "69", label: "Legal and accounting activities" },
  { code: "70", label: "Activities of head offices; management consultancy activities" },
  { code: "71", label: "Architectural and engineering activities; technical testing and analysis" },
  { code: "72", label: "Scientific research and development" },
  { code: "73", label: "Advertising and market research" },
  { code: "74", label: "Other professional, scientific and technical activities" },
  { code: "75", label: "Veterinary activities" },
  { code: "77", label: "Rental and leasing activities" },
  { code: "78", label: "Employment activities" },
  { code: "79", label: "Travel agency, tour operator and tourist assistance activities" },
  { code: "80", label: "Security and investigation activities" },
  { code: "81", label: "Services to buildings and landscape activities" },
  { code: "82", label: "Office administrative, office support and other business support activities" },
  { code: "84", label: "Public administration and defence; compulsory social security" },
  { code: "85", label: "Education" },
  { code: "86", label: "Human health activities" },
  { code: "87", label: "Residential care activities" },
  { code: "88", label: "Social work activities without accommodation" },
  { code: "90", label: "Creative, arts and entertainment activities" },
  { code: "91", label: "Libraries, archives, museums and other cultural activities" },
  { code: "92", label: "Gambling and betting activities" },
  { code: "93", label: "Sports activities and amusement and recreation activities" },
  { code: "94", label: "Activities of membership organizations" },
  { code: "95", label: "Repair of computers and personal and household goods" },
  { code: "96", label: "Other personal service activities" },
  { code: "97", label: "Activities of households as employers of domestic personnel" },
  { code: "98", label: "Undifferentiated goods- and services-producing activities of private households" },
  { code: "99", label: "Activities of extraterritorial organizations and bodies" },
] as const;

/** Curated subset of 5-digit NIC sub-classes frequently seen in Indian CINs. */
export const NIC_SUBCLASSES: Readonly<Record<string, string>> = {
  "46200": "Wholesale of agricultural raw materials and live animals",
  "46300": "Wholesale of food, beverages and tobacco",
  "46400": "Wholesale of household goods",
  "46500": "Wholesale of machinery, equipment and supplies",
  "46600": "Wholesale of construction materials, hardware, plumbing and heating equipment",
  "46900": "Non-specialised wholesale trade",
  "47110": "Retail sale in non-specialised stores with food, beverages or tobacco predominating",
  "47190": "Other retail sale in non-specialised stores",
  "47990": "Other retail sale not in stores, stalls or markets",
  "49210": "Other passenger land transport",
  "55100": "Short term accommodation activities",
  "58110": "Book publishing",
  "58200": "Software publishing",
  "62011": "Computer programming activities — custom software development for a client",
  "62012": "Computer programming activities — software development for sale",
  "62013": "Web page designing",
  "62020": "Computer consultancy and computer facilities management activities",
  "62090": "Other information technology and computer service activities",
  "62099": "Other information technology and computer service activities n.e.c.",
  "63110": "Data processing, hosting and related activities",
  "63120": "Web portals",
  "64200": "Activities of holding companies",
  "64990": "Other financial service activities, except insurance and pension funding, n.e.c.",
  "66120": "Activities of security and commodity exchanges",
  "66190": "Activities auxiliary to financial service activities n.e.c.",
  "66300": "Fund management activities",
  "68100": "Real estate activities with own or leased property",
  "68200": "Real estate activities on a fee or contract basis",
  "70200": "Management consultancy activities",
  "71100": "Architectural and engineering activities and related technical consultancy",
  "71200": "Technical testing and analysis",
  "72100": "Research and experimental development on natural sciences and engineering",
  "72200": "Research and experimental development on social sciences and humanities",
  "73100": "Advertising",
  "74100": "Specialized design activities",
  "74999": "Other professional, scientific and technical activities n.e.c.",
  "85100": "Pre-primary and primary education",
  "85499": "Other education n.e.c.",
  "86100": "Hospital activities",
  "86900": "Other human health activities",
  "96020": "Hairdressing and other beauty treatment",
};

export interface IndustryLookupResult {
  code: string;
  divisionCode: string;
  divisionLabel: string | null;
  label: string | null;
  matchedCurated: boolean;
  /** True when the first two digits match a known NIC division. */
  divisionKnown: boolean;
}

const DIVISION_LOOKUP: Readonly<Record<string, NicDivision>> = Object.fromEntries(
  NIC_DIVISIONS.map((division) => [division.code, division]),
);

/** Look up a five-digit industry code. Input must already be validated as five digits. */
export function lookupIndustryCode(code: string): IndustryLookupResult {
  const divisionCode = code.slice(0, 2);
  const division = DIVISION_LOOKUP[divisionCode] ?? null;
  const curated = NIC_SUBCLASSES[code] ?? null;
  return {
    code,
    divisionCode,
    divisionLabel: division ? `${divisionCode} — ${division.label}` : null,
    label: curated,
    matchedCurated: curated !== null,
    divisionKnown: division !== null,
  };
}
