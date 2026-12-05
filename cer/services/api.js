// Thin typed client for the HAL backend. Errors use the backend's { error: { code, message, details } } envelope.
const TOKEN_KEY = "hal.reviewerToken";

export class ApiError extends Error {
  status;
  code;
  details;
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getReviewerToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) ?? "";
  }
  catch {
    return "";
  }
}

export function setReviewerToken(token) {
  try {
    if (token)
      sessionStorage.setItem(TOKEN_KEY, token);
    else
      sessionStorage.removeItem(TOKEN_KEY);
  }
  catch {
    /* storage unavailable: the token simply is not remembered */
  }
}

async function request(path, init = {}, reviewer = false) {
  const headers = new Headers(init.headers);
  if (reviewer) {
    const token = getReviewerToken();
    if (!token)
      throw new ApiError(401, "missing_token", "Enter your reviewer token (top right) first");
    headers.set("X-Reviewer-Token", token);
  }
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
  post: (path, body, reviewer = false) => request(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) }, reviewer),
  postForm: (path, form) => request(path, { method: "POST", body: form }),
};

export const downloadUrl = (path) => `/api/cer${path}`;

