import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { answerRegulationQuery } from "../application/answer-regulation-query.js";
import { createJsonFileVectorStore } from "../infrastructure/json-file-vector-store.js";
import { createOpenAiChatModel } from "../infrastructure/openai-chat-model.js";
import { createOpenAiEmbeddingModel } from "../infrastructure/openai-embedding-model.js";
import { loadEnv, requireEnv } from "./load-env.js";

loadEnv();

const root = resolve(fileURLToPath(new URL(".", import.meta.url)), "../..");
const vectorPath = resolve(root, "data", "vector-store.json");

const main = async (): Promise<void> => {
  const apiKey = requireEnv("OPENAI_API_KEY");
  const embeddingModel = createOpenAiEmbeddingModel({
    apiKey,
    model: process.env.OPENAI_EMBEDDING_MODEL ?? "text-embedding-3-small",
  });
  const chatModel = createOpenAiChatModel({
    apiKey,
    model: process.env.OPENAI_CHAT_MODEL ?? "gpt-4o-mini",
  });
  const vectorStore = createJsonFileVectorStore({ filePath: vectorPath });
  const rl = createInterface({ input, output });
  output.write(
    "KEC / 산업안전보건법 RAG 챗 (종료: 빈 줄 또는 Ctrl+C)\n질문: "
  );
  for (;;) {
    const line = await rl.question("");
    const question = line.trim();
    if (question.length === 0) {
      rl.close();
      break;
    }
    const answer = await answerRegulationQuery(
      { embeddingModel, vectorStore, chatModel },
      { question }
    );
    output.write(`\n${answer}\n\n질문: `);
  }
};

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
