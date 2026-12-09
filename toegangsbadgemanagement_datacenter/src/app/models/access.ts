export interface AccessCheckResult {
  allowed: boolean;
  reason: string | null;   // null wanneer toegang is toegestaan
}
