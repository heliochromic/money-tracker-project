import { ChangeEvent, FormEvent, RefObject, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { AssistantTransactionDraft, sendAssistantChat } from "@/api/assistant";
import { ApiError } from "@/api/http";
import { createTransaction } from "@/api/transactions";

type MessageDraft = AssistantTransactionDraft & {
  clientId: string;
};

type AssistantMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  route?: "question" | "add_transaction" | "reject";
  drafts?: MessageDraft[];
};

type AssistantPanelState = {
  prompt: string;
  selectedImageName: string | null;
  messages: AssistantMessage[];
  errorMessage: string | null;
  isSubmitting: boolean;
  isAddingDraft: boolean;
  addedDraftIds: string[];
  addingDraftId: string | null;
  onPromptChange: (event: ChangeEvent<HTMLTextAreaElement>) => void;
  onImageChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onAddDraft: (draft: MessageDraft) => void;
  clearImage: () => void;
  inputRef: RefObject<HTMLInputElement>;
};

function makeId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function useAssistantPanel(): AssistantPanelState {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [prompt, setPrompt] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [selectedImageName, setSelectedImageName] = useState<string | null>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [addedDraftIds, setAddedDraftIds] = useState<string[]>([]);
  const [addingDraftId, setAddingDraftId] = useState<string | null>(null);

  const chatMutation = useMutation({
    mutationFn: sendAssistantChat,
    onSuccess: (response, variables) => {
      const drafts = response.transactions.map((draft, index) => ({
        ...draft,
        clientId: makeId(`draft-${index}`)
      }));

      setMessages((current) => [
        ...current,
        {
          id: makeId("user"),
          role: "user",
          text: variables.prompt || (variables.image ? `Uploaded receipt: ${variables.image.name}` : "Sent an image")
        },
        {
          id: makeId("assistant"),
          role: "assistant",
          text: response.reply,
          route: response.route,
          drafts
        }
      ]);
      setPrompt("");
      setSelectedImage(null);
      setSelectedImageName(null);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
      setErrorMessage(null);
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
        return;
      }
      setErrorMessage("Assistant request failed");
    }
  });

  const addDraftMutation = useMutation({
    mutationFn: async (draft: MessageDraft) => {
      await createTransaction(draft);
      return draft.clientId;
    },
    onMutate: (draft) => {
      setAddingDraftId(draft.clientId);
    },
    onSuccess: (draftId) => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      setAddedDraftIds((current) => (current.includes(draftId) ? current : [...current, draftId]));
      setAddingDraftId(null);
      setErrorMessage(null);
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Failed to add transaction");
      }
      setAddingDraftId(null);
    }
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!prompt.trim() && !selectedImage) {
      setErrorMessage("Enter a prompt or attach an image");
      return;
    }
    setErrorMessage(null);
    chatMutation.mutate({
      prompt: prompt.trim(),
      image: selectedImage
    });
  };

  return {
    prompt,
    selectedImageName,
    messages,
    errorMessage,
    isSubmitting: chatMutation.isPending,
    isAddingDraft: addDraftMutation.isPending,
    addedDraftIds,
    addingDraftId,
    onPromptChange: (event) => setPrompt(event.target.value),
    onImageChange: (event) => {
      const file = event.target.files?.[0] ?? null;
      setSelectedImage(file);
      setSelectedImageName(file?.name ?? null);
    },
    onSubmit,
    onAddDraft: (draft) => addDraftMutation.mutate(draft),
    clearImage: () => {
      setSelectedImage(null);
      setSelectedImageName(null);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    },
    inputRef
  };
}
