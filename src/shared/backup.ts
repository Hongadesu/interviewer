export interface BackupCounts {
  applications: number
  events: number
}

/** What restoring the chosen backup would replace. */
export interface RestorePreview {
  /** ISO 8601, UTC. */
  exportedAt: string
  backup: BackupCounts
  current: BackupCounts
}
