import { researchHandler } from "../server/handlers/research";
import { vercelHandler } from "../server/vercel";

export default vercelHandler(researchHandler);
