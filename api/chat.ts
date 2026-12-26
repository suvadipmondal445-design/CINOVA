import { chatHandler } from "../server/handlers/chat";
import { vercelHandler } from "../server/vercel";

export default vercelHandler(chatHandler);
