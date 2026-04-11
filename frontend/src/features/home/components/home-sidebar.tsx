import { useEffect, useRef, useState } from "react";

import { useAssistantPanel } from "@/features/home/hooks/use-assistant-panel";
import { useTransactionForm } from "@/features/home/hooks/use-transaction-form";

export function HomeSidebar() {
  const [activePanel, setActivePanel] = useState<"transaction" | "assistant" | null>(null);
  const form = useTransactionForm();
  const assistant = useAssistantPanel();
  const threadRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = threadRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [assistant.messages]);

  return (
    <div className={activePanel === "assistant" ? "dashboard-sidebar assistant-open" : "dashboard-sidebar"}>
      <form
        className={activePanel === "transaction" ? "aside-card utility-card accordion-card expanded" : "aside-card utility-card accordion-card"}
        onSubmit={form.onSubmit}
      >
        <button
          aria-expanded={activePanel === "transaction"}
          className="accordion-toggle"
          onClick={() => setActivePanel(activePanel === "transaction" ? null : "transaction")}
          type="button"
        >
          <div>
            <p className="section-label">Transaction</p>
            <h2>add transactions manually</h2>
          </div>
          <span className="accordion-icon">{activePanel === "transaction" ? "−" : "+"}</span>
        </button>
        <div className={activePanel === "transaction" ? "accordion-body expanded" : "accordion-body"}>
          <div className="accordion-inner">
            <label className="field">
              <span>Type</span>
              <select className="select-input" onChange={form.onTypeChange} value={form.type}>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
                <option value="investment">Investment</option>
              </select>
            </label>
            <label className="field">
              <span>Category</span>
              <select className="select-input" onChange={form.onCategoryChange} value={form.category}>
                {form.categories.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Name</span>
              <input onChange={form.onNameChange} type="text" value={form.name} />
            </label>
            <label className="field">
              <span>Amount</span>
              <input onChange={form.onAmountChange} step="0.01" type="number" value={form.amount} />
            </label>
            <label className="field">
              <span>Date</span>
              <input onChange={form.onDateChange} type="date" value={form.date} />
            </label>
            {form.errorMessage ? <p className="surface-copy">{form.errorMessage}</p> : null}
            <button className="primary-button" disabled={form.isPending} type="submit">
              {form.isPending ? "Saving..." : "Add transaction"}
            </button>
          </div>
        </div>
      </form>

      <form
        className={
          activePanel === "assistant"
            ? "aside-card utility-card accordion-card assistant-card expanded"
            : "aside-card utility-card accordion-card assistant-card"
        }
        onSubmit={assistant.onSubmit}
      >
        <button
          aria-expanded={activePanel === "assistant"}
          className="accordion-toggle"
          onClick={() => setActivePanel(activePanel === "assistant" ? null : "assistant")}
          type="button"
        >
          <div>
            <p className="section-label">AI assistant</p>
            <h2>or ask assistant to help or answer any question</h2>
          </div>
          <span className="accordion-icon">{activePanel === "assistant" ? "−" : "+"}</span>
        </button>
        <div className={activePanel === "assistant" ? "accordion-body expanded" : "accordion-body"}>
          <div className="accordion-inner assistant-panel">
            <div className="assistant-thread-wrap">
              {assistant.messages.length > 0 ? (
                <div className="assistant-thread" ref={threadRef}>
                  <div className="assistant-thread-spacer" />
                  {assistant.messages.map((message) => (
                    <article className={`assistant-message assistant-message-${message.role}`} key={message.id}>
                      <strong>{message.role === "user" ? "You" : "Assistant"}</strong>
                      <p>{message.text}</p>
                      {message.drafts?.length ? (
                        <div className="assistant-drafts">
                          {message.drafts.map((draft) => {
                            const isAdded = assistant.addedDraftIds.includes(draft.clientId);
                            const isPending = assistant.addingDraftId === draft.clientId && assistant.isAddingDraft;

                            return (
                              <div className="assistant-draft-card" key={draft.clientId}>
                                <div className="assistant-draft-copy">
                                  <span className={`transaction-badge badge-${draft.type}`}>{draft.type}</span>
                                  <strong>{draft.name}</strong>
                                  <span>
                                    {draft.category} · ${draft.amount}
                                  </span>
                                  {draft.timestamp ? <span>{new Date(draft.timestamp).toLocaleDateString()}</span> : null}
                                </div>
                                <button
                                  className={isAdded ? "secondary-button" : "primary-button"}
                                  disabled={isAdded || isPending}
                                  onClick={() => assistant.onAddDraft(draft)}
                                  type="button"
                                >
                                  {isAdded ? "Added" : isPending ? "Adding..." : "Add transaction"}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ) : null}
                    </article>
                  ))}
                </div>
              ) : (
                <div className="assistant-empty-state">
                  <p className="section-label">Chat</p>
                  <strong>Ask about spending or upload a receipt.</strong>
                  <p>New messages stay pinned to the bottom.</p>
                </div>
              )}
            </div>
            <div className="assistant-composer">
              <label className="field">
                <span>Prompt</span>
                <textarea
                  className="prompt-input"
                  onChange={assistant.onPromptChange}
                  placeholder="Ask about trends, unusual expenses, or ways to save more this month."
                  rows={5}
                  value={assistant.prompt}
                />
              </label>
              <input
                accept="image/*"
                className="sr-only"
                onChange={assistant.onImageChange}
                ref={assistant.inputRef}
                type="file"
              />
              <button className="receipt-button" onClick={() => assistant.inputRef.current?.click()} type="button">
                <span className="receipt-button-icon" aria-hidden="true">
                  <svg fill="none" height="18" viewBox="0 0 24 24" width="18" xmlns="http://www.w3.org/2000/svg">
                    <path
                      d="M8 7L9.6 5H14.4L16 7H19C20.1046 7 21 7.89543 21 9V17C21 18.1046 20.1046 19 19 19H5C3.89543 19 3 18.1046 3 17V9C3 7.89543 3.89543 7 5 7H8Z"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.8"
                    />
                    <circle cx="12" cy="13" r="3.5" stroke="currentColor" strokeWidth="1.8" />
                  </svg>
                </span>
                <span>{assistant.selectedImageName ?? "Or send photo of your receipt"}</span>
              </button>
              {assistant.selectedImageName ? (
                <button className="secondary-button" onClick={assistant.clearImage} type="button">
                  Remove image
                </button>
              ) : null}
              {assistant.errorMessage ? <p className="surface-copy">{assistant.errorMessage}</p> : null}
              <button className="primary-button" disabled={assistant.isSubmitting} type="submit">
                {assistant.isSubmitting ? "Thinking..." : "Send to assistant"}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
