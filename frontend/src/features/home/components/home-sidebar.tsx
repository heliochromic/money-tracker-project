import { ChangeEvent, FormEvent, useState } from "react";

const categories = ["Food", "Transport", "Housing", "Health", "Shopping", "Other"];

export function HomeSidebar() {
  const [activePanel, setActivePanel] = useState<"expense" | "assistant" | null>(null);
  const [category, setCategory] = useState(categories[0]);
  const [expenseName, setExpenseName] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("2026-04-05");
  const [prompt, setPrompt] = useState("");

  const onExpenseSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  const onPromptSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  return (
    <div className="dashboard-sidebar">
      <form
        className={activePanel === "expense" ? "aside-card utility-card accordion-card expanded" : "aside-card utility-card accordion-card"}
        onSubmit={onExpenseSubmit}
      >
        <button
          aria-expanded={activePanel === "expense"}
          className="accordion-toggle"
          onClick={() => setActivePanel(activePanel === "expense" ? null : "expense")}
          type="button"
        >
          <div>
            <p className="section-label">Expense</p>
            <h2>add expenses manually</h2>
          </div>
          <span className="accordion-icon">{activePanel === "expense" ? "−" : "+"}</span>
        </button>
        <div className={activePanel === "expense" ? "accordion-body expanded" : "accordion-body"}>
          <div className="accordion-inner">
            <label className="field">
              <span>Category</span>
              <div className="inline-field">
                <select
                  className="select-input"
                  onChange={(event: ChangeEvent<HTMLSelectElement>) => setCategory(event.target.value)}
                  value={category}
                >
                  {categories.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                <button className="square-button" type="button">
                  Edit
                </button>
              </div>
            </label>
            <label className="field">
              <span>Expense name</span>
              <input onChange={(event) => setExpenseName(event.target.value)} type="text" value={expenseName} />
            </label>
            <label className="field">
              <span>Amount</span>
              <input onChange={(event) => setAmount(event.target.value)} type="number" value={amount} />
            </label>
            <label className="field">
              <span>Date</span>
              <input onChange={(event) => setDate(event.target.value)} type="date" value={date} />
            </label>
            <button className="primary-button" type="submit">
              Add expense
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
