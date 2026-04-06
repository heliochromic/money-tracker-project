import { z } from "zod";

import { apiRequest, apiRequestVoid } from "@/api/http";

export const authUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  created_at: z.string(),
  updated_at: z.string(),
  email_verified_at: z.string().nullable()
});

export const authResponseSchema = z.object({
  user: authUserSchema
});

const loginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

const registerRequestSchema = loginRequestSchema.extend({
  name: z.string().trim().min(1)
});

export type AuthUser = z.infer<typeof authUserSchema>;

export function register(input: z.infer<typeof registerRequestSchema>) {
  return apiRequest(authResponseSchema, {
    method: "POST",
    path: "/auth/register",
    body: JSON.stringify(registerRequestSchema.parse(input))
  });
}

export function login(input: z.infer<typeof loginRequestSchema>) {
  return apiRequest(authResponseSchema, {
    method: "POST",
    path: "/auth/login",
    body: JSON.stringify(loginRequestSchema.parse(input))
  });
}

export function getCurrentUser() {
  return apiRequest(authResponseSchema, {
    method: "GET",
    path: "/auth/me"
  });
}

export function logout() {
  return apiRequestVoid({
    method: "POST",
    path: "/auth/logout"
  });
}

export function deleteAccount() {
  return apiRequestVoid({
    method: "DELETE",
    path: "/auth/me"
  });
}
