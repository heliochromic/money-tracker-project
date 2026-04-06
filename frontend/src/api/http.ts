import { ZodType } from "zod";

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api/v1";

type RequestOptions = RequestInit & {
  path: string;
};

type ErrorPayload = {
  error?: {
    detail?: string;
  };
};

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function parseError(response: Response): Promise<never> {
  let message = `Request failed with status ${response.status}`;

  try {
    const payload = (await response.json()) as ErrorPayload;
    if (payload.error?.detail) {
      message = payload.error.detail;
    }
  } catch {
    // Keep the fallback message when the response body is empty or invalid JSON.
  }

  throw new ApiError(message, response.status);
}

export async function apiRequest<T>(
  schema: ZodType<T>,
  options: RequestOptions
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${options.path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  if (!response.ok) {
    return parseError(response);
  }

  const payload: unknown = await response.json();
  return schema.parse(payload);
}

export async function apiRequestVoid(options: RequestOptions): Promise<void> {
  const response = await fetch(`${API_BASE_URL}${options.path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    }
  });

  if (!response.ok) {
    return parseError(response);
  }
}
