export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

// Central fetch wrapper targeting /api so the dev proxy and httpOnly cookies work.
// Returns null on HTTP 204 and throws ApiError on error statuses or unreadable JSON.
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch('/api' + path, options);

  if (response.status === 204) {
    return null as T;
  }

  let data: { error?: string } | null = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new ApiError(data?.error ?? 'Onbekende fout', response.status);
  }

  return data as T;
}

// Sends a JSON payload to the API using the given HTTP method.
export function sendJson<T>(method: string, path: string, body: object): Promise<T> {
  return api<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

// Builds a query string and skips empty values (undefined, null, '').
// Returns '' when empty, otherwise '?' followed by the encoded parameters.
export function buildQuery(params: Record<string, string | number | undefined | null>): string {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') {
      continue;
    }
    searchParams.set(key, String(value));
  }

  const query = searchParams.toString();
  return query ? '?' + query : '';
}
