import type { BatchStatus } from "@/lib/data/ops/launch";
import type { StatusTone } from "@/lib/domain/requests";

export const BATCH_TONE: Record<BatchStatus, StatusTone> = {
  assembling: "neutral",
  ready: "attention",
  authorized: "positive",
  closed: "muted",
};

export const BATCH_LABEL: Record<BatchStatus, string> = {
  assembling: "Being assembled",
  ready: "Ready for the founder",
  authorized: "Authorized",
  closed: "Closed",
};
