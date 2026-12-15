import { useCallback, useEffect, useMemo, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "/api";
const EMPTY_FORM = {
  description: "",
  amount: "",
  type: "expense",
  category: "",
  date: new Date().toISOString().slice(0, 10)
};
const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2
});

async function request(path, options) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || "Something went wrong. Please try again.");
  }
  return response.status === 204 ? null : response.json();
}

function localDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Unknown date"
    : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function App() {
  const [transactions, setTransactions] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [typeFilter, setTypeFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (typeFilter !== "all") params.set("type", typeFilter);
      if (categoryFilter.trim()) params.set("category", categoryFilter.trim());
      const query = params.toString();
      setTransactions(await request(`/transactions${query ? `?${query}` : ""}`));
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [typeFilter, categoryFilter]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const totals = useMemo(
    () =>
      transactions.reduce(
        (sum, transaction) => {
          if (transaction.type === "income") sum.income += transaction.amount;
          else sum.expense += transaction.amount;
          return sum;
        },
        { income: 0, expense: 0 }
      ),
    [transactions]
  );

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function beginEdit(transaction) {
    setEditingId(transaction._id);
    setForm({
      description: transaction.description,
      amount: String(transaction.amount),
      type: transaction.type,
      category: transaction.category,
      date: new Date(transaction.date).toISOString().slice(0, 10)
    });
    document.getElementById("transaction-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, date: new Date().toISOString().slice(0, 10) });
  }

  async function submitTransaction(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = { ...form, amount: Number(form.amount), date: new Date(`${form.date}T12:00:00`).toISOString() };
      await request(editingId ? `/transactions/${editingId}` : "/transactions", {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify(payload)
      });
      cancelEdit();
      await loadTransactions();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteTransaction(id) {
    if (!window.confirm("Delete this transaction? This can't be undone.")) return;
    setError("");
    try {
      await request(`/transactions/${id}`, { method: "DELETE" });
      if (id === editingId) cancelEdit();
      await loadTransactions();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Pennywise home">
          <span className="brand-mark">p</span>
          <span>pennywise</span>
        </a>
        <span className="privacy-note"><span className="status-dot" /> Your money, your overview</span>
      </header>

      <section className="intro">
        <div>
          <p className="eyebrow">PERSONAL FINANCE, MADE SIMPLE</p>
          <h1>A little more mindful<br />with your <span>money.</span></h1>
          <p className="intro-copy">See what came in, where it went, and feel good about the choices you make.</p>
        </div>
        <div className="date-stamp">
          <span className="date-icon" aria-hidden="true">◷</span>
          <span><strong>{new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</strong><small>YOUR MONEY JOURNAL</small></span>
        </div>
      </section>

      <section className="summary-grid" aria-label="Transaction totals">
        <article className="summary-card balance-card">
          <div className="summary-heading"><span className="summary-icon balance-icon">↗</span><span>NET BALANCE</span></div>
          <strong className={totals.income - totals.expense < 0 ? "negative" : ""}>{currency.format(totals.income - totals.expense)}</strong>
          <small>Across {transactions.length} {transactions.length === 1 ? "transaction" : "transactions"}</small>
        </article>
        <article className="summary-card">
          <div className="summary-heading"><span className="summary-icon income-icon">↓</span><span>TOTAL INCOME</span></div>
          <strong>{currency.format(totals.income)}</strong>
          <small>Money that came in</small>
        </article>
        <article className="summary-card">
          <div className="summary-heading"><span className="summary-icon expense-icon">↑</span><span>TOTAL SPENT</span></div>
          <strong>{currency.format(totals.expense)}</strong>
          <small>Money that went out</small>
        </article>
      </section>

      <div className="content-grid">
        <section className="panel transactions-panel">
          <div className="panel-heading">
            <div><p className="eyebrow">YOUR ACTIVITY</p><h2>Transactions <span className="count-pill">{transactions.length}</span></h2></div>
          </div>
          <div className="filters">
            <label className="filter-control"><span className="sr-only">Filter by transaction type</span>
              <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
                <option value="all">All activity</option><option value="expense">Expenses</option><option value="income">Income</option>
              </select>
            </label>
            <label className="filter-control category-search"><span className="sr-only">Filter by category</span>
              <span aria-hidden="true">⌕</span>
              <input value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} placeholder="Find a category" />
            </label>
          </div>

          {error && <div className="alert" role="alert"><span>{error}</span><button type="button" className="text-button" onClick={loadTransactions}>Try again</button></div>}

          {loading ? (
            <div className="empty-state"><span className="loader" /> Loading your transactions...</div>
          ) : transactions.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">✳</span>
              <strong>{typeFilter !== "all" || categoryFilter ? "No matching transactions" : "A fresh start"}</strong>
              <span>{typeFilter !== "all" || categoryFilter ? "Try changing your filters." : "Your first transaction is just a few details away."}</span>
            </div>
          ) : (
            <ul className="transaction-list">
              {transactions.map((transaction) => (
                <li className="transaction-row" key={transaction._id}>
                  <span className={`transaction-icon ${transaction.type}`}>{transaction.type === "income" ? "↓" : "↗"}</span>
                  <div className="transaction-details">
                    <strong>{transaction.description}</strong>
                    <span>{transaction.category} <i /> {localDate(transaction.date)}</span>
                  </div>
                  <strong className={`transaction-amount ${transaction.type}`}>
                    {transaction.type === "income" ? "+" : "−"}{currency.format(transaction.amount)}
                  </strong>
                  <div className="row-actions">
                    <button type="button" className="icon-button" aria-label={`Edit ${transaction.description}`} onClick={() => beginEdit(transaction)}>✎</button>
                    <button type="button" className="icon-button delete-button" aria-label={`Delete ${transaction.description}`} onClick={() => deleteTransaction(transaction._id)}>×</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="panel form-panel" id="transaction-form">
          <div className="panel-heading">
            <div><p className="eyebrow">{editingId ? "MAKE A CHANGE" : "KEEP TRACK"}</p><h2>{editingId ? "Edit entry" : "New entry"}</h2></div>
            <span className="form-mark">{editingId ? "✎" : "+"}</span>
          </div>
          <form onSubmit={submitTransaction}>
            <fieldset className="type-toggle">
              <legend className="sr-only">Transaction type</legend>
              <button type="button" className={form.type === "expense" ? "selected expense-selected" : ""} onClick={() => setForm((current) => ({ ...current, type: "expense" }))}>↗ &nbsp; Expense</button>
              <button type="button" className={form.type === "income" ? "selected income-selected" : ""} onClick={() => setForm((current) => ({ ...current, type: "income" }))}>↓ &nbsp; Income</button>
            </fieldset>
            <label className="form-label">What was it for?
              <input name="description" value={form.description} onChange={updateForm} placeholder="e.g. Weekly groceries" maxLength="120" required />
            </label>
            <div className="form-row">
              <label className="form-label">Amount
                <div className="amount-input"><span>₹</span><input name="amount" type="number" value={form.amount} onChange={updateForm} placeholder="0.00" min="0.01" max="1000000000" step="0.01" required /></div>
              </label>
              <label className="form-label">Date
                <input name="date" type="date" value={form.date} onChange={updateForm} required />
              </label>
            </div>
            <label className="form-label">Category
              <input name="category" value={form.category} onChange={updateForm} placeholder="e.g. Food, Home, Salary" maxLength="40" required />
            </label>
            <button type="submit" className="submit-button" disabled={saving}>
              {saving ? "Saving..." : editingId ? "Save changes" : "Add transaction"} <span aria-hidden="true">→</span>
            </button>
            {editingId && <button type="button" className="cancel-button" onClick={cancelEdit}>Cancel editing</button>}
          </form>
          <p className="form-footnote"><span>✦</span> Small steps add up. You're doing great.</p>
        </aside>
      </div>
      <footer className="footer"><span>pennywise</span><span>A little clarity goes a long way.</span></footer>
    </main>
  );
}
