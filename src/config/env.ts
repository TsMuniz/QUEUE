import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config();

export interface AppConfig {
  port: number;
  tenancyOcid: string;
  userOcid: string;
  region: string;
  fingerprint: string;
  privateKey: string;
  passphrase: string | null;
  queueId: string;
  queueEndpoint: string;
  defaultVisibilityInSeconds?: number;
  defaultTimeoutInSeconds?: number;
  channelFilter?: string;
}

const requiredEnvVars = [
  "OCI_TENANCY_OCID",
  "OCI_USER_OCID",
  "OCI_REGION",
  "OCI_FINGERPRINT",
  "OCI_QUEUE_ID",
  "OCI_QUEUE_ENDPOINT"
] as const;

type RequiredEnvVar = (typeof requiredEnvVars)[number];

function requireEnv(name: RequiredEnvVar): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function normalizePrivateKey(): string {
  const inlineKey = process.env.OCI_PRIVATE_KEY;
  if (inlineKey && inlineKey.trim().length > 0) {
    return inlineKey.replace(/\\n/g, "\n");
  }

  const keyPath = process.env.OCI_PRIVATE_KEY_PATH;
  if (keyPath && keyPath.trim().length > 0) {
    const resolvedPath = keyPath.startsWith("~")
      ? path.join(process.env.HOME ?? "", keyPath.slice(1))
      : keyPath;
    return fs.readFileSync(resolvedPath, "utf-8");
  }

  throw new Error(
    "You must provide either OCI_PRIVATE_KEY or OCI_PRIVATE_KEY_PATH to authenticate with OCI."
  );
}

function optionalNumberFromEnv(name: string): number | undefined {
  const rawValue = process.env[name];
  if (!rawValue || rawValue.trim().length === 0) {
    return undefined;
  }

  const parsedValue = Number(rawValue);
  if (Number.isNaN(parsedValue)) {
    throw new Error(`Environment variable ${name} must be a valid number.`);
  }

  return parsedValue;
}

const rawEndpoint = requireEnv("OCI_QUEUE_ENDPOINT").trim();
const sanitizedEndpoint = rawEndpoint
  .replace(/\/20210201\/?$/i, "")
  .replace(/\/$/, "");

const config: AppConfig = {
  port: Number(process.env.PORT ?? 3000),
  tenancyOcid: requireEnv("OCI_TENANCY_OCID"),
  userOcid: requireEnv("OCI_USER_OCID"),
  region: requireEnv("OCI_REGION"),
  fingerprint: requireEnv("OCI_FINGERPRINT"),
  privateKey: normalizePrivateKey(),
  passphrase: process.env.OCI_PASSPHRASE ?? null,
  queueId: requireEnv("OCI_QUEUE_ID"),
  queueEndpoint: sanitizedEndpoint
};

const defaultVisibility = optionalNumberFromEnv("OCI_QUEUE_MESSAGE_VISIBILITY_SECONDS");
if (defaultVisibility !== undefined) {
  config.defaultVisibilityInSeconds = defaultVisibility;
}

const defaultTimeout = optionalNumberFromEnv("OCI_QUEUE_MESSAGE_TIMEOUT_SECONDS");
if (defaultTimeout !== undefined) {
  config.defaultTimeoutInSeconds = defaultTimeout;
}

if (process.env.OCI_QUEUE_CHANNEL?.trim()) {
  config.channelFilter = process.env.OCI_QUEUE_CHANNEL.trim();
}

export const appConfig: AppConfig = config;
