import { companyHandler } from "../server/handlers/company";
import { vercelHandler } from "../server/vercel";

export default vercelHandler(companyHandler);
