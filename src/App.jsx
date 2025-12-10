import React, { useState, useRef, useEffect } from "react";
import "./App.css";

/**
 * FilterableSelect
 * - items: [{ label: "INDIA - 18", value: "18", meta: "INDIA|18" }, ...]
 * - placeholder: string
 * - onChange(value, item)
 *
 * Behavior:
 * - When user clicks the control it opens a small panel with a search input at top ("Filter")
 * - Typing filters items by label or meta text (case-insensitive)
 * - Clicking an item selects it and closes the panel
 * - The control displays the selected label
 */
/* FilterableSelect unchanged in behaviour but adapted to block display */
function FilterableSelect({ items, placeholder, value, onChange, id }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const containerRef = useRef();

  useEffect(() => {
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const filtered = items.filter((it) => {
    const f = filter.trim().toLowerCase();
    if (!f) return true;
    const searchable = (it.label + " " + (it.meta || "")).toLowerCase();
    return searchable.indexOf(f) !== -1;
  });

  const selectedItem = items.find((it) => it.value === value);

  return (
    <div className="fs-container" ref={containerRef}>
      <button
        type="button"
        className={`fs-control ${open ? "open" : ""}`}
        onClick={() => { setOpen((s) => !s); setFilter(""); }}
        aria-haspopup="listbox"
        aria-expanded={open}
        id={id}
      >
        <span className="fs-value">{selectedItem ? selectedItem.label : placeholder}</span>
        <span className="fs-arrow">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="fs-panel" role="dialog" aria-labelledby={id}>
          <div className="fs-filter-row">
            <label className="fs-filter-label">Filter</label>
            <input
              className="fs-filter-input"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search by name or code..."
              autoFocus
            />
          </div>

          <div role="listbox" className="fs-list">
            {filtered.length === 0 && <div className="fs-empty">No matches</div>}
            {filtered.map((it) => (
              <div
                key={it.value}
                className="fs-item"
                role="option"
                onClick={() => { onChange(it.value, it); setOpen(false); }}
              >
                <div className="fs-item-label">{it.label}</div>
                {it.meta && <div className="fs-item-meta">{it.meta}</div>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PPERaiseForm() {
  const defaultSummaryText = `Start Time - 
Business Impact - 
Root Cause - 
Next Steps - `;

  const initial = {
    businessUnit: "",
    severity: "",
    summary: defaultSummaryText,
    client: "",
    product: "",
    environment: "Production",
    assignmentGroup: "",
    requesterName: "",
    requesterEmail: "",
    relatedIncidentId: "",
  };

  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");
  const [successData, setSuccessData] = useState(null);

  // sample data
  const businessUnits = [
    { label: "Payments", value: "payments" },
    { label: "Wealth", value: "wealth" },
    { label: "Operations", value: "ops" },
    { label: "Platform", value: "platform" },
    { label: "Security", value: "security" },
  ];

  const clientItems = [
    { label: "Reliance - 001", value: "001", meta: "Reliance|001" },
    { label: "INDIA - 18", value: "18", meta: "INDIA|18" },
    { label: "ACME Corp - 222", value: "222", meta: "ACME|222" },
    { label: "Contoso - 333", value: "333", meta: "Contoso|333" },
    { label: "Globex - 444", value: "444", meta: "Globex|444" },
  ];

  const productItems = [
    { label: "Advisor Compensation (BRACS)", value: "BRACS", meta: "Advisor Compensation|BRACS" },
    { label: "Trade Engine (TRDENG)", value: "TRDENG", meta: "Trade Engine|TRDENG" },
    { label: "Settlement (SETTLE)", value: "SETTLE", meta: "Settlement|SETTLE" },
    { label: "Risk Platform (RISK)", value: "RISK", meta: "Risk Platform|RISK" },
    { label: "Reporting (REPRS)", value: "REPRS", meta: "Reporting|REPRS" },
  ];

  const severityOptions = [
    { label: "Sev 1", value: "sev1" },
    { label: "Sev 2", value: "sev2" },
    { label: "Sev 3", value: "sev3" },
  ];

  const environmentOptions = ["Production", "UAT", "QA", "Development"];

  function updateField(name, val) {
    setForm((s) => ({ ...s, [name]: val }));
    setErrors((e) => ({ ...e, [name]: "" }));
  }

  function validate() {
    const newErr = {};
    if (!form.businessUnit) newErr.businessUnit = "Business Unit is required";
    if (!form.severity) newErr.severity = "Severity is required";
    if (!form.summary || !form.summary.trim()) newErr.summary = "Summary is required";
    if (!form.client) newErr.client = "Client is required";
    if (!form.product) newErr.product = "Product is required";
    if (!form.assignmentGroup) newErr.assignmentGroup = "Assignment group is required";
    if (!form.requesterName) newErr.requesterName = "Requester name is required";
    if (!form.requesterEmail) newErr.requesterEmail = "Requester email is required";
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.requesterEmail)) newErr.requesterEmail = "Invalid email";
    setErrors(newErr);
    return Object.keys(newErr).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setApiError("");
    setSuccessData(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const response = await fetch("/api/ppe/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Failed to create PPE");

      setSuccessData({ ppeNumber: data.ppeNumber || data.entryId || "(not returned)", ppeUrl: data.ppeUrl || "" });
      setForm(initial);
    } catch (err) {
      setApiError(err.message || "Failed to create PPE");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="ppe-page">
      <div className="ppe-left">
        <div className="ppe-card">
          <h2 className="ppe-header">PPE Form Submit</h2>

          <form onSubmit={handleSubmit} className="ppe-form-vertical">
            <div className="form-field">
              <label className="label">Business Unit supporting the Client <span className="req">*</span></label>
              <select value={form.businessUnit} onChange={(e) => updateField("businessUnit", e.target.value)} className={`input ${errors.businessUnit ? "input-error" : ""}`}>
                <option value="">Select</option>
                {businessUnits.map((b) => (<option key={b.value} value={b.value}>{b.label}</option>))}
              </select>
              {errors.businessUnit && <div className="error">{errors.businessUnit}</div>}
            </div>

            <div className="form-field">
              <label className="label">Severity <span className="req">*</span></label>
              <select value={form.severity} onChange={(e) => updateField("severity", e.target.value)} className={`input ${errors.severity ? "input-error" : ""}`}>
                <option value="">Select</option>
                {severityOptions.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
              {errors.severity && <div className="error">{errors.severity}</div>}
            </div>

            <div className="form-field">
              <label className="label">Summary <span className="req">*</span></label>
              <textarea name="summary" value={form.summary} onChange={(e) => updateField("summary", e.target.value)} className={`textarea ${errors.summary ? "input-error" : ""}`} rows={5} />
              {errors.summary && <div className="error">{errors.summary}</div>}
            </div>

            <div className="form-field">
              <label className="label">Client <span className="req">*</span></label>
              <FilterableSelect items={clientItems} placeholder="Select client" value={form.client} onChange={(val) => updateField("client", val)} id="client-select" />
              {errors.client && <div className="error">{errors.client}</div>}
            </div>

            <div className="form-field">
              <label className="label">Product <span className="req">*</span></label>
              <FilterableSelect items={productItems} placeholder="Select product" value={form.product} onChange={(val) => updateField("product", val)} id="product-select" />
              {errors.product && <div className="error">{errors.product}</div>}
            </div>

            <div className="form-field">
              <label className="label">Environment</label>
              <select value={form.environment} onChange={(e) => updateField("environment", e.target.value)} className="input">
                {environmentOptions.map((env) => <option key={env} value={env}>{env}</option>)}
              </select>
            </div>

            <div className="form-field">
              <label className="label">Assignment Group <span className="req">*</span></label>
              <input value={form.assignmentGroup} onChange={(e) => updateField("assignmentGroup", e.target.value)} className={`input ${errors.assignmentGroup ? "input-error" : ""}`} placeholder="e.g. Payments L3 Support" />
              {errors.assignmentGroup && <div className="error">{errors.assignmentGroup}</div>}
            </div>

            <div className="form-field">
              <label className="label">Requester Name <span className="req">*</span></label>
              <input value={form.requesterName} onChange={(e) => updateField("requesterName", e.target.value)} className={`input ${errors.requesterName ? "input-error" : ""}`} />
              {errors.requesterName && <div className="error">{errors.requesterName}</div>}
            </div>

            <div className="form-field">
              <label className="label">Requester Email <span className="req">*</span></label>
              <input value={form.requesterEmail} onChange={(e) => updateField("requesterEmail", e.target.value)} className={`input ${errors.requesterEmail ? "input-error" : ""}`} placeholder="you@company.com" />
              {errors.requesterEmail && <div className="error">{errors.requesterEmail}</div>}
            </div>

            <div className="form-field">
              <label className="label">Related Incident (optional)</label>
              <input value={form.relatedIncidentId} onChange={(e) => updateField("relatedIncidentId", e.target.value)} className="input" placeholder="INC0000xxxxx" />
            </div>
          </form>
        </div>
      </div>

      <div className="ppe-right">
        <div className="sidebar-card">
          <div className="sidebar-top">
            <button className="btn submit-btn" onClick={(e) => { document.querySelector("form")?.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true })); }} disabled={submitting}>
              {submitting ? "Creating PPE..." : "Submit request"}
            </button>

            <button className="btn secondary clear-btn" onClick={() => { setForm(initial); setErrors({}); setApiError(""); setSuccessData(null); }} disabled={submitting}>
              Clear
            </button>
          </div>

          <div className="sidebar-metadata">
            <h4>Last action</h4>
            {apiError && <div className="error-box">{apiError}</div>}
            {successData && (
              <div className="success-box">
                <div><strong>PPE:</strong> <span className="mono">{successData.ppeNumber}</span></div>
                {successData.ppeUrl && <div><a href={successData.ppeUrl} target="_blank" rel="noreferrer">Open in SmartIT</a></div>}
              </div>
            )}
            <div className="help">
              <p>Notes:</p>
              <ul>
                <li>All required fields are marked *</li>
                <li>Client / Product lists are searchable</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}