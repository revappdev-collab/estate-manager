import { ESTATE_NOW } from "@/lib/format";
import type { WorkOrder } from "@/mock/types";

export type MaintenanceState = "completed" | "overdue" | "upcoming" | "unscheduled";

/** Upcoming or overdue is judged against the scheduled date and the estate clock. */
export function maintenanceState(w: WorkOrder): MaintenanceState {
  if (w.status === "completed" || w.status === "closed") return "completed";
  if (!w.scheduled) return "unscheduled";
  return Date.parse(w.scheduled) < Date.parse(ESTATE_NOW) ? "overdue" : "upcoming";
}
