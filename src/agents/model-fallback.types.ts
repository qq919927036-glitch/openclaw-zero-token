import type {
  FailoverReason,
  ModelErrorClassification,
} from "./pi-embedded-helpers.js";

export type ModelCandidate = {
  provider: string;
  model: string;
};

export type FallbackAttempt = {
  provider: string;
  model: string;
  error: string;
  reason?: FailoverReason;
  status?: number;
  code?: string;
  classification?: ModelErrorClassification;
};
