/** Job pipeline stages — shared by server and client (no server-only code). */
export const JOB_STATUSES = [
  "new",
  "contacted",
  "booked",
  "in_progress",
  "completed",
  "cancelled",
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number];

export const STATUS_LABELS: Record<JobStatus, string> = {
  new: "New",
  contacted: "Contacted",
  booked: "Booked in",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled / Lost",
};
