import { z } from "zod";

import { apiRequest } from "@/api/http";

const assistantTransactionDraftSchema = z.object({
  type: z.enum(["expense", "income", "investment"]),
  name: z.string(),
  description: z.string(),
  category: z.string(),
  amount: z.string(),
  notes: z.string().nullable(),
  timestamp: z.string().nullable()
});

export const assistantChatResponseSchema = z.object({
  route: z.enum(["question", "add_transaction", "reject"]),
  reply: z.string(),
  transactions: z.array(assistantTransactionDraftSchema)
});

export type AssistantChatResponse = z.infer<typeof assistantChatResponseSchema>;
export type AssistantTransactionDraft = z.infer<typeof assistantTransactionDraftSchema>;

type AssistantChatPayload = {
  prompt: string;
  image?: File | null;
};

export function sendAssistantChat({ prompt, image }: AssistantChatPayload) {
  const formData = new FormData();
  formData.append("prompt", prompt);
  if (image) {
    formData.append("image", image);
  }

  return apiRequest(assistantChatResponseSchema, {
    method: "POST",
    path: "/assistant/chat",
    body: formData
  });
}
