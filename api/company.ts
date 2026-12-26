import { companyHandler } from "../server/handlers/company.js";
import { vercelHandler } from "../server/vercel.js";

export default vercelHandler(companyHandler);
