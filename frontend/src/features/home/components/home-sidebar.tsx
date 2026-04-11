import { FormEvent, useState } from "react";

import { useTransactionForm } from "@/features/home/hooks/use-transaction-form";

export function HomeSidebar() {
  const [activePanel, setActivePanel] = useState<"transaction" | "assistant" | null>(null);
  const [prompt, setPrompt] = useState("");
  const form = useTransactionForm();

  const onPromptSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  return (
    <div className="dashboard-sidebar">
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
        className={activePanel === "assistant" ? "aside-card utility-card accordion-card expanded" : "aside-card utility-card accordion-card"}
        onSubmit={onPromptSubmit}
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
          <div className="accordion-inner">
            <label className="field">
              <span>Prompt</span>
              <textarea
                className="prompt-input"
                onChange={(event) => setPrompt(event.target.value)}
                placeholder="Ask about trends, unusual expenses, or ways to save more this month."
                rows={5}
                value={prompt}
              />
            </label>
            <button className="receipt-button" type="button">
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
              <span>Or send photo of your receipt</span>
            </button>
            <button className="primary-button" type="submit">
              Ask the question
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
