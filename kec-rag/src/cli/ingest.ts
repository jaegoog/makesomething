import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ingestFile } from "../application/ingest-file.js";
import { createJsonFileVectorStore } from "../infrastructure/json-file-vector-store.js";
import { createOpenAiEmbeddingModel } from "../infrastructure/openai-embedding-model.js";
import { createPdfDocumentParser } from "../infrastructure/parsers/pdf-document-parser.js";
import { createDocxDocumentParser } from "../infrastructure/parsers/docx-document-parser.js";
import { createXlsxDocumentParser } from "../infrastructure/parsers/xlsx-document-parser.js";
import { loadEnv, requireEnv } from "./load-env.js";

loadEnv();

const root = resolve(fileURLToPath(new URL(".", import.meta.url)), "../..");
const vectorPath = resolve(root, "data", "vector-store.json");

const main = async (): Promise<void> => {
  const args = process.argv.slice(2);
  if (args.length < 2) {
    console.error(
      "Usage: npm run ingest -- <file-path> <source-label>\nExample: npm run ingest -- ./docs/kec.pdf \"KEC 2024\""
    );
    process.exit(1);
  }
  const [filePath, sourceLabel] = args;
  if (!filePath || !sourceLabel) {
    process.exit(1);
  }
  const absolutePath = resolve(process.cwd(), filePath);
  const embeddingModel = createOpenAiEmbeddingModel({
    apiKey: requireEnv("OPENAI_API_KEY"),
    model: process.env.OPENAI_EMBEDDING_MODEL ?? "text-embedding-3-small",
  });
  const vectorStore = createJsonFileVectorStore({ filePath: vectorPath });
  const parsers = [
    createPdfDocumentParser(),
    createDocxDocumentParser(),
    createXlsxDocumentParser(),
  ] as const;
  const result = await ingestFile(
    { parsers, embeddingModel, vectorStore },
    { filePath: absolutePath, sourceLabel }
  );
  console.log(`Indexed ${result.chunksIndexed} chunks from ${absolutePath}`);
};

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
