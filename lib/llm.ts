import OpenAI from "openai";

const apiKey = process.env.OPENAI_API_KEY;

export const fastClient = apiKey
  ? new OpenAI({ apiKey, baseURL: process.env.OPENAI_FAST_BASE_URL })
  : null;

export const slowClient = apiKey
  ? new OpenAI({ apiKey, baseURL: process.env.OPENAI_SLOW_BASE_URL })
  : null;

export const FAST_MODEL = process.env.OPENAI_FAST_MODEL || "gpt-4o-mini";
export const SLOW_MODEL = process.env.OPENAI_SLOW_MODEL || "gpt-5.4";

export function isFastMock() {
  return !fastClient;
}

export function isSlowMock() {
  return !slowClient;
}
