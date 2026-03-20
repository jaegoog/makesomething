import { config } from "dotenv";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const loadEnv = (): void => {
  const here = fileURLToPath(new URL(".", import.meta.url));
  const root = resolve(here, "../..");
  config({ path: resolve(root, ".env") });
};

export const requireEnv = (key: string): string => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }
  return value;
};
