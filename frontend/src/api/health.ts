import { z } from "zod";

import { apiRequest } from "@/api/http";

export const healthSchema = z.object({
  status: z.string(),
  app_name: z.string(),
  version: z.string(),
  environment: z.string(),
  database: z.string()
});

export type Health = z.infer<typeof healthSchema>;

export function getHealth(): Promise<Health> {
  return apiRequest(healthSchema, {
    method: "GET",
    path: "/health"
  });
}
