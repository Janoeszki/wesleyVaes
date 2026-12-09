export interface AccessCheckResult {
  allowed: boolean;
  reason: string | null;   // null when access is allowed
}
