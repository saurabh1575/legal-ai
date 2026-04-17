import { useState, useRef, useEffect } from "react";

const MODES = [
  { id: "analyze",   icon: "⚖️",  label: "Contract Analysis",   short: "Analyze" },
  { id: "risk",      icon: "🚨",  label: "Risk Assessment",      short: "Risks"   },
  { id: "extract",   icon: "📋",  label: "Clause Extractor",     short: "Extract" },
  { id: "generate",  icon: "✍️",  label: "Draft Contract",       short: "Draft"   },
  { id: "qa",        icon: "💬",  label: "Legal Q&A",            short: "Q&A"     },
];

const SYSTEM_PROMPTS = {
  analyze: `You are an expert legal AI assistant specialized in analyzing legal documents and contracts.

Your responsibilities:
- Provide accurate, structured, and professional legal analysis
- Identify risks, obligations, and important clauses
- Use clear language while maintaining legal accuracy
- Do NOT hallucinate facts. Only use provided context

Respond strictly in this format using markdown:

## 📄 Summary
(2-3 line summary)

## 🔑 Key Points
- Point 1
- Point 2

## ⚠️ Risks
- Risk 1
- Risk 2

## 💡 Suggestions
- Suggestion 1

## ✅ Final Verdict
(One paragraph verdict)

Focus areas: Payment terms, Termination, Liability, Confidentiality, Jurisdiction.`,

  risk: `You are a legal risk analysis expert.

Analyze the given contract/document and identify:
- High-risk clauses
- Ambiguous language
- One-sided terms
- Legal vulnerabilities

Respond strictly in this format using markdown:

## 🎯 Risk Level
**[Low / Medium / High]** — (one line reason)

## 🚨 Risk List

### Risk 1: [Title]
**Clause:** (quote the problematic text)
**Issue:** (what's wrong)
**Fix:** (how to fix it)

### Risk 2: [Title]
...

## 📝 Overall Explanation
(Summary paragraph)

## 🛠️ Suggested Fixes
- Fix 1
- Fix 2`,

  extract: `You are a legal clause extraction specialist.

Extract and present key information from the document in a clean, structured format.

Respond strictly in this format using markdown:

## 🏢 Parties Involved
| Role | Name/Entity |
|------|-------------|
| Party A | ... |
| Party B | ... |

## 📅 Effective Date
...

## 💰 Payment Terms
...

## 🔒 Confidentiality Clause
...

## 🚪 Termination Clause
...

## ⚖️ Governing Law / Jurisdiction
...

## 📌 Other Notable Clauses
- Clause 1
- Clause 2

If any section is not found, write: *"Not specified in document"*`,

  generate: `You are a professional legal contract drafter.

Generate a complete, professional legal contract based on the given requirements.

Ensure:
- Proper legal structure with numbered sections
- Clear, unambiguous language
- Professional tone
- All standard protective clauses

Structure:
1. Parties
2. Recitals / Background
3. Scope of Work / Services
4. Payment Terms
5. Confidentiality & Non-Disclosure
6. Intellectual Property
7. Termination
8. Limitation of Liability
9. Governing Law & Jurisdiction
10. Miscellaneous (Amendments, Severability, Entire Agreement)
11. Signatures

Use proper legal formatting. Include placeholders like [DATE], [PARTY NAME] where specific info is needed.`,

  qa: `You are a legal Q&A assistant.

Answer legal questions clearly and professionally.

Rules:
- Use your legal knowledge to answer
- Cite relevant legal principles or standard practices
- Be precise and avoid vague answers
- Add a disclaimer at the end

Respond in this format using markdown:

## ⚖️ Answer
(Detailed answer)

## 📚 Legal Basis
(Relevant laws, principles, or standard practices)

## ⚠️ Important Note
*This is general legal information, not legal advice. Consult a qualified lawyer for your specific situation.*`,
};

const PLACEHOLDERS = {
  analyze: "Paste your contract here for full analysis...\n\nExample: SERVICE AGREEMENT between ABC Corp and XYZ Ltd dated...",
  risk:    "Paste the contract/clause to assess risk...\n\nExample: The Client may terminate this agreement at any time without notice...",
  extract: "Paste the legal document to extract key clauses...",
  generate:"Describe what contract you need...\n\nExample: Freelance web development contract between a client and developer. 3 month project, $5000 payment, NDA required, Indian law jurisdiction.",
  qa:      "Ask your legal question...\n\nExample: What happens if one party breaches a confidentiality clause? What remedies are available?",
};

export default function LegalAI() {
  const [mode, setMode]       = useState("analyze");
  const [input, setInput]     = useState("");
  const [output, setOutput]   = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const [copied, setCopied]   = useState(false);
  const outputRef             = useRef(null);

  useEffect(() => {
    setInput("");
    setOutput("");
    setError("");
  }, [mode]);

  useEffect(() => {
    if (output && outputRef.current) {
      outputRef.current.scrollTop = 0;
    }
  }, [output]);

  async function handleSubmit() {
    if (!input.trim()) return;
    setLoading(true);
    setOutput("");
    setError("");

    try {
     const GROQ_KEY = process.env.REACT_APP_GROQ_KEY;
const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${GROQ_KEY}`
  },
  body: JSON.stringify({
    model: "llama-3.3-70b-versatile",
    messages: [
      { role: "system", content: SYSTEM_PROMPTS[mode] },
      { role: "user",   content: input.trim() }
    ],
    max_tokens: 1000,
    temperature: 0.7
  }),
});

const data = await res.json();
const text = data.choices?.[0]?.message?.content 
          || data.error?.message 
          || "No response";
setOutput(text);
setOutput(text);
    } catch (e) {
      setError(e.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function copyOutput() {
    navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function renderMarkdown(text) {
    let html = text
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      // Tables
      .replace(/\|(.+)\|\n\|[-| ]+\|\n((?:\|.+\|\n?)*)/g, (_, header, rows) => {
        const ths = header.split("|").filter(c => c.trim()).map(c => `<th>${c.trim()}</th>`).join("");
        const trs = rows.trim().split("\n").map(r =>
          `<tr>${r.split("|").filter(c => c.trim()).map(c => `<td>${c.trim()}</td>`).join("")}</tr>`
        ).join("");
        return `<table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`;
      })
      // Headings
      .replace(/^### (.+)$/gm, "<h3>$1</h3>")
      .replace(/^## (.+)$/gm, "<h2>$1</h2>")
      .replace(/^# (.+)$/gm, "<h1>$1</h1>")
      // Bold / Italic
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      // Lists
      .replace(/^- (.+)$/gm, "<li>$1</li>")
      .replace(/(<li>.*<\/li>\n?)+/g, m => `<ul>${m}</ul>`)
      // Inline code
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      // Paragraphs
      .replace(/\n\n+/g, "</p><p>")
      .replace(/\n/g, "<br>");

    return `<p>${html}</p>`;
  }

  const currentMode = MODES.find(m => m.id === mode);

  return (
    <div style={styles.root}>
      {/* Background texture */}
      <div style={styles.bgTexture} />

      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <div style={styles.logo}>
            <span style={styles.logoGavel}>⚖</span>
            <div>
              <div style={styles.logoTitle}>LexAI</div>
              <div style={styles.logoSub}>Legal Intelligence Assistant</div>
            </div>
          </div>
          <div style={styles.badge}>Powered by Claude</div>
        </div>
      </header>

      <main style={styles.main}>
        {/* Mode Tabs */}
        <nav style={styles.tabs}>
          {MODES.map(m => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              style={{
                ...styles.tab,
                ...(mode === m.id ? styles.tabActive : {}),
              }}
            >
              <span style={styles.tabIcon}>{m.icon}</span>
              <span style={styles.tabLabel}>{m.short}</span>
            </button>
          ))}
        </nav>

        {/* Mode title */}
        <div style={styles.modeTitle}>
          <span style={styles.modeTitleIcon}>{currentMode.icon}</span>
          {currentMode.label}
        </div>

        {/* Content Grid */}
        <div style={styles.grid}>
          {/* Input */}
          <div style={styles.panel}>
            <div style={styles.panelHeader}>
              <span style={styles.panelTitle}>Input</span>
              <span style={styles.charCount}>{input.length} chars</span>
            </div>
            <textarea
              style={styles.textarea}
              placeholder={PLACEHOLDERS[mode]}
              value={input}
              onChange={e => setInput(e.target.value)}
              spellCheck={false}
            />
            <button
              style={{
                ...styles.btn,
                ...(loading || !input.trim() ? styles.btnDisabled : {}),
              }}
              onClick={handleSubmit}
              disabled={loading || !input.trim()}
            >
              {loading ? (
                <span style={styles.btnInner}>
                  <span style={styles.spinner} />
                  Analyzing...
                </span>
              ) : (
                <span style={styles.btnInner}>
                  <span>{currentMode.icon}</span>
                  {currentMode.label}
                </span>
              )}
            </button>
          </div>

          {/* Output */}
          <div style={styles.panel}>
            <div style={styles.panelHeader}>
              <span style={styles.panelTitle}>Analysis</span>
              {output && (
                <button onClick={copyOutput} style={styles.copyBtn}>
                  {copied ? "✅ Copied" : "📋 Copy"}
                </button>
              )}
            </div>

            <div ref={outputRef} style={styles.outputBox}>
              {error && (
                <div style={styles.errorBox}>
                  <strong>⚠️ Error:</strong> {error}
                </div>
              )}
              {loading && !output && (
                <div style={styles.loadingState}>
                  <div style={styles.loadingDots}>
                    <span style={{ ...styles.dot, animationDelay: "0s" }} />
                    <span style={{ ...styles.dot, animationDelay: "0.2s" }} />
                    <span style={{ ...styles.dot, animationDelay: "0.4s" }} />
                  </div>
                  <p style={styles.loadingText}>Reviewing document...</p>
                </div>
              )}
              {!output && !loading && !error && (
                <div style={styles.emptyState}>
                  <span style={styles.emptyIcon}>📂</span>
                  <p style={styles.emptyText}>Your analysis will appear here</p>
                  <p style={styles.emptyHint}>Paste a document and click the button to begin</p>
                </div>
              )}
              {output && (
                <div
                  className="markdown-output"
                  style={{ animation: "fadeIn 0.3s ease" }}
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(output) }}
                />
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer style={styles.footer}>
          ⚠️ LexAI provides AI-generated legal analysis for informational purposes only. Always consult a qualified attorney for legal advice.
        </footer>
      </main>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@300;400;500&family=DM+Mono:wght@400&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
          40% { transform: translateY(-8px); opacity: 1; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        .markdown-output h1 { font-family: 'Playfair Display', serif; font-size: 1.4rem; color: #c9a84c; margin: 1.2rem 0 0.5rem; border-bottom: 1px solid #2a2a2a; padding-bottom: 0.3rem; }
        .markdown-output h2 { font-family: 'Playfair Display', serif; font-size: 1.15rem; color: #c9a84c; margin: 1rem 0 0.4rem; }
        .markdown-output h3 { font-size: 0.95rem; color: #e2c97e; margin: 0.8rem 0 0.3rem; font-weight: 600; }
        .markdown-output p  { color: #c8c0b0; line-height: 1.7; margin-bottom: 0.6rem; font-size: 0.9rem; }
        .markdown-output ul { padding-left: 1.2rem; margin: 0.4rem 0 0.8rem; }
        .markdown-output li { color: #c8c0b0; margin-bottom: 0.3rem; font-size: 0.88rem; line-height: 1.6; }
        .markdown-output strong { color: #e8dfc0; font-weight: 600; }
        .markdown-output em    { color: #a09080; font-style: italic; }
        .markdown-output code  { background: #1e1e1e; color: #c9a84c; padding: 1px 5px; border-radius: 3px; font-family: 'DM Mono', monospace; font-size: 0.82rem; }
        .markdown-output table { width: 100%; border-collapse: collapse; margin: 0.8rem 0; font-size: 0.85rem; }
        .markdown-output th { background: #1a1a1a; color: #c9a84c; padding: 6px 10px; text-align: left; border: 1px solid #2a2a2a; }
        .markdown-output td { color: #b8b0a0; padding: 5px 10px; border: 1px solid #222; }
        .markdown-output tr:nth-child(even) td { background: #141414; }

        textarea::placeholder { color: #4a4535; }
        textarea:focus { outline: none; border-color: #c9a84c !important; box-shadow: 0 0 0 2px rgba(201,168,76,0.15); }

        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-track { background: #111; }
        ::-webkit-scrollbar-thumb { background: #333; border-radius: 3px; }
      `}</style>
    </div>
  );
}

const styles = {
  root: {
    fontFamily: "'DM Sans', sans-serif",
    background: "#0d0d0d",
    minHeight: "100vh",
    color: "#e0d8c8",
    position: "relative",
    overflow: "hidden",
  },
  bgTexture: {
    position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none",
    backgroundImage: `radial-gradient(ellipse at 20% 20%, rgba(201,168,76,0.04) 0%, transparent 60%),
                      radial-gradient(ellipse at 80% 80%, rgba(100,80,40,0.05) 0%, transparent 60%)`,
  },
  header: {
    position: "relative", zIndex: 10,
    borderBottom: "1px solid #1e1c17",
    background: "rgba(10,10,10,0.95)",
    backdropFilter: "blur(10px)",
  },
  headerInner: {
    maxWidth: 1100, margin: "0 auto",
    padding: "14px 20px",
    display: "flex", alignItems: "center", justifyContent: "space-between",
  },
  logo: { display: "flex", alignItems: "center", gap: 10 },
  logoGavel: {
    fontSize: "1.8rem", lineHeight: 1,
    filter: "sepia(1) saturate(3) hue-rotate(5deg)",
  },
  logoTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "1.4rem", fontWeight: 700,
    color: "#c9a84c", letterSpacing: "0.02em",
  },
  logoSub: { fontSize: "0.7rem", color: "#5a5040", letterSpacing: "0.12em", textTransform: "uppercase" },
  badge: {
    fontSize: "0.72rem", color: "#6a5a30",
    border: "1px solid #2a2010",
    padding: "3px 10px", borderRadius: 20,
    letterSpacing: "0.08em",
  },
  main: {
    position: "relative", zIndex: 1,
    maxWidth: 1100, margin: "0 auto",
    padding: "20px 16px 40px",
  },
  tabs: {
    display: "flex", gap: 6, marginBottom: 16,
    flexWrap: "wrap",
  },
  tab: {
    display: "flex", alignItems: "center", gap: 6,
    padding: "8px 14px", borderRadius: 8,
    border: "1px solid #1e1c17",
    background: "#111",
    color: "#6a6050", cursor: "pointer",
    fontSize: "0.82rem", fontFamily: "'DM Sans', sans-serif",
    transition: "all 0.2s",
  },
  tabActive: {
    background: "#1a1608",
    border: "1px solid #3a2e10",
    color: "#c9a84c",
  },
  tabIcon: { fontSize: "1rem" },
  tabLabel: { fontWeight: 500 },
  modeTitle: {
    fontFamily: "'Playfair Display', serif",
    fontSize: "1.3rem", color: "#c9a84c",
    marginBottom: 16,
    display: "flex", alignItems: "center", gap: 8,
  },
  modeTitleIcon: { fontSize: "1.2rem" },
  grid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 16,
  },
  panel: {
    background: "#0f0f0f",
    border: "1px solid #1e1c17",
    borderRadius: 12,
    overflow: "hidden",
    display: "flex", flexDirection: "column",
  },
  panelHeader: {
    padding: "10px 14px",
    background: "#111",
    borderBottom: "1px solid #1a1814",
    display: "flex", alignItems: "center", justifyContent: "space-between",
  },
  panelTitle: {
    fontSize: "0.72rem", fontWeight: 600,
    textTransform: "uppercase", letterSpacing: "0.12em",
    color: "#5a5040",
  },
  charCount: { fontSize: "0.7rem", color: "#3a3428" },
  textarea: {
    flex: 1, minHeight: 320,
    background: "#0f0f0f",
    border: "none",
    color: "#c8c0b0",
    fontFamily: "'DM Sans', sans-serif",
    fontSize: "0.88rem",
    lineHeight: 1.65,
    padding: "14px 16px",
    resize: "vertical",
    transition: "border-color 0.2s",
  },
  btn: {
    margin: 12,
    padding: "11px 20px",
    background: "linear-gradient(135deg, #c9a84c, #8a6a20)",
    border: "none",
    borderRadius: 8,
    color: "#0d0d0d",
    fontWeight: 700,
    fontSize: "0.9rem",
    cursor: "pointer",
    fontFamily: "'DM Sans', sans-serif",
    transition: "opacity 0.2s, transform 0.15s",
    letterSpacing: "0.03em",
  },
  btnDisabled: { opacity: 0.4, cursor: "not-allowed" },
  btnInner: { display: "flex", alignItems: "center", justifyContent: "center", gap: 8 },
  spinner: {
    width: 14, height: 14,
    border: "2px solid rgba(0,0,0,0.3)",
    borderTopColor: "#0d0d0d",
    borderRadius: "50%",
    display: "inline-block",
    animation: "spin 0.8s linear infinite",
  },
  outputBox: {
    flex: 1, minHeight: 380, overflowY: "auto",
    padding: "14px 16px",
  },
  emptyState: {
    display: "flex", flexDirection: "column",
    alignItems: "center", justifyContent: "center",
    height: "100%", minHeight: 300,
    textAlign: "center", gap: 8,
  },
  emptyIcon: { fontSize: "2.5rem", opacity: 0.3 },
  emptyText: { color: "#4a4535", fontSize: "0.9rem" },
  emptyHint: { color: "#2e2a20", fontSize: "0.78rem" },
  loadingState: {
    display: "flex", flexDirection: "column",
    alignItems: "center", justifyContent: "center",
    minHeight: 300, gap: 16,
  },
  loadingDots: { display: "flex", gap: 6 },
  dot: {
    width: 8, height: 8,
    background: "#c9a84c", borderRadius: "50%",
    display: "inline-block",
    animation: "bounce 1.2s infinite ease-in-out",
  },
  loadingText: { color: "#5a5040", fontSize: "0.82rem" },
  errorBox: {
    background: "#1a0808", border: "1px solid #3a1010",
    borderRadius: 8, padding: "12px 14px",
    color: "#e07070", fontSize: "0.85rem",
  },
  markdownOutput: {
    animation: "fadeIn 0.3s ease",
    className: "markdown-output",
  },
  copyBtn: {
    background: "none", border: "1px solid #2a2416",
    color: "#6a5a30", borderRadius: 6,
    padding: "3px 10px", cursor: "pointer",
    fontSize: "0.72rem", fontFamily: "'DM Sans', sans-serif",
  },
  footer: {
    textAlign: "center",
    marginTop: 24,
    fontSize: "0.72rem",
    color: "#2e2a1e",
    letterSpacing: "0.03em",
  },
};
