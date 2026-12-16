export class ApiError extends Error {
  constructor(kind, operation, { status, cause } = {}) {
    super(`Masterkit API ${operation}: ${kind}${status ? ` (${status})` : ''}`, { cause });
    this.name = 'ApiError';
    this.kind = kind;
    this.operation = operation;
    this.status = status;
  }
}

export function createJsonClient(baseUrl, { fetchImpl = globalThis.fetch, timeoutMs = 8000 } = {}) {
  const base = baseUrl.replace(/\/$/, '');
  return async function request(operation, { path, params, body, allowNotFound = false, signal, decode }) {
    const query = params ? `?${new URLSearchParams(params)}` : '';
    const timeout = AbortSignal.timeout(timeoutMs);
    const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const transportError = cause => new ApiError(
      signal?.aborted ? 'aborted' : timeout.aborted ? 'timeout' : 'transport', operation, { cause }
    );
    let response;
    try {
      response = await fetchImpl(`${base}/${path}${query}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: body === undefined
          ? { Accept: 'application/json' }
          : { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        credentials: 'same-origin',
        redirect: 'error',
        signal: requestSignal,
      });
    } catch (cause) {
      throw transportError(cause);
    }
    if (allowNotFound && response.status === 404) return null;
    if (!response.ok) throw new ApiError('http', operation, { status: response.status });

    try {
      return decode(await response.json());
    } catch (cause) {
      if (requestSignal.aborted) throw transportError(cause);
      throw new ApiError('invalid-response', operation, { status: response.status, cause });
    }
  };
}
