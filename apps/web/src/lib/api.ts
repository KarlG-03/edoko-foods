/** API origin from VITE_API_URL (inlined at build). Must be absolute https URL, not a service slug. */
export function getApiBaseUrl(): string {
  return resolveViteApiBaseUrl(import.meta.env.VITE_API_URL);
}

export function requireApiBaseUrl(): string {
  const base = getApiBaseUrl();
  if (!base) {
    throw new Error(
      'App is not connected to the API. Set VITE_API_URL on the web static site (e.g. https://api.edoko-foods.app) and redeploy.',
    );
  }
  return base;
}

function resolveViteApiBaseUrl(raw: string | undefined): string {
  const trimmed = raw?.trim();
  if (!trimmed) {
    return '';
  }

  let base = trimmed.replace(/\/$/, '');
  if (base.startsWith('/')) {
    return '';
  }

  if (!/^https?:\/\//i.test(base)) {
    base = `https://${base}`;
  }

  try {
    const url = new URL(base);
    const host = url.hostname;
    if (
      !host.includes('.') &&
      host !== 'localhost' &&
      !host.startsWith('127.')
    ) {
      return '';
    }
    return url.origin;
  } catch {
    return '';
  }
}

async function parseError(res: Response): Promise<string> {
  let message = res.statusText;
  try {
    const body = (await res.json()) as { message?: string | string[] };
    if (typeof body.message === 'string') {
      message = body.message;
    } else if (Array.isArray(body.message)) {
      message = body.message.join(', ');
    }
  } catch {
    const t = await res.text();
    if (t) message = t;
  }
  return message;
}

/** Unauthenticated API call (all public storefront routes). */
export async function publicJson<T>(path: string): Promise<T> {
  const res = await fetch(`${requireApiBaseUrl()}${path}`);
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return res.json() as Promise<T>;
}
