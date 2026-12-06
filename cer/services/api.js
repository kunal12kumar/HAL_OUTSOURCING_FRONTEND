// Thin typed client for the HAL backend. Errors use the backend's { error: { code, message, details } } envelope.
export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, init = {}) {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData))
    headers.set("Content-Type", "application/json");
  const res = await fetch(`/api/cer${path}`, { ...init, headers, cache: "no-store" });
  if (!res.ok) {
    let code = "http_error";
    let message = `${res.status} ${res.statusText}`;
    let details;
    try {
      const body = await res.json();
      if (body?.error)
        ({ code, message, details } = body.error);
      else if (body?.detail)
        message = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
    }
    catch {
      /* non-JSON error body */
    }
    throw new ApiError(res.status, code, message, details);
  }
  return (res.status === 204 ? undefined : await res.json());
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) }),
  postForm: (path, form) => request(path, { method: "POST", body: form }),
};

export const downloadUrl = (path) => `/api/cer${path}`;

