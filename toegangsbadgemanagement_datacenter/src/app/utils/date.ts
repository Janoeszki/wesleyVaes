const pad = (value: number): string => String(value).padStart(2, '0');

// Converts an API ISO date string to local YYYY-MM-DDTHH:mm for datetime-local.
// Returns '' for null, empty input, or an invalid date.
export function toInputDateTime(iso: string | null): string {
  if (!iso) {
    return '';
  }

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

// Converts a datetime-local value to local MySQL format YYYY-MM-DD HH:mm:ss.
// Returns '' on empty input so the timezone matches MySQL NOW().
export function toApiDateTime(local: string): string {
  const trimmed = local.trim();
  if (!trimmed) {
    return '';
  }

  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    return trimmed.replace('T', ' ') + ':00';   // '2026-12-09T14:30' becomes '2026-12-09 14:30:00'
  }

  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    return trimmed.replace('T', ' ');
  }

  return trimmed;
}
