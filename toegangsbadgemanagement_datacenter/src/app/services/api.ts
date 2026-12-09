export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

// Centrale fetch-wrapper richting /api zodat de dev-server proxy en httpOnly-cookies werken.
// Geeft null terug bij HTTP 204 en gooit ApiError bij foutstatussen of onleesbare JSON.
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

// Verstuurt een JSON-payload met de opgegeven HTTP-methode naar de API.
export function sendJson<T>(method: string, path: string, body: object): Promise<T> {
  return api<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

// Bouwt een querystring en slaat lege waarden (undefined, null, '') over.
// Geeft '' terug zonder parameters, anders '?' gevolgd door de parameters.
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
