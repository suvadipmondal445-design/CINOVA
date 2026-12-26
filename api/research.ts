import { researchHandler } from "../server/handlers/research.js";
import { vercelHandler } from "../server/vercel.js";

export default vercelHandler(researchHandler);
