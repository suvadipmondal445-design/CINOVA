import { chatHandler } from "../server/handlers/chat.js";
import { vercelHandler } from "../server/vercel.js";

export default vercelHandler(chatHandler);
