"use client";

import { useState, useRef, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

// ─── Step IDs ───────────────────────────────────────────────────────────────
const STEP = { DESCRIBE: "describe", BUILD: "build", QUESTIONS: "questions", CHAT: "chat" };

// ─── Helpers ─────────────────────────────────────────────────────────────────
async function post(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error ?? `Request failed (${res.status})`);
  }
  return res.json();
}

// ─── Build Steps ─────────────────────────────────────────────────────────────
const BUILD_STEPS = [
  "Parsing your intent",
  "Generating agent profile",
  "Crafting personalisation questions",
  "Initialising memory",
  "Deploying agent",
];

// ─── Root Page ────────────────────────────────────────────────────────────────
export default function AgentPageWrapper() {
  return (
    <Suspense>
      <AgentPage />
    </Suspense>
  );
}

function AgentPage() {
  const params = useSearchParams();
  const [step, setStep] = useState(STEP.DESCRIBE);
  const [description, setDescription] = useState("");
  const [agentData, setAgentData] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [error, setError] = useState("");

  // Auto-start if ?desc= is present (coming from landing page)
  useEffect(() => {
    const desc = params.get("desc");
    if (desc && desc.trim().length > 2) {
      handleDescribe(desc.trim());
    }
  }, []);

  async function handleDescribe(desc) {
    setDescription(desc);
    setStep(STEP.BUILD);
    setError("");
    try {
      const data = await post("/api/create-agent", { description: desc });
      setAgentData(data);
      await new Promise((r) => setTimeout(r, 600));
      setStep(STEP.QUESTIONS);
    } catch (e) {
      setError(e.message);
      setStep(STEP.DESCRIBE);
    }
  }

  function handleAnswers(ans) {
    setAnswers(ans);
    setStep(STEP.CHAT);
  }

  return (
    <div className="min-h-screen bg-bg text-fg font-sans">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-line bg-bg/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-white">
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                <path d="M8 1.5L4 9h3.5L6 14.5l5-7H7.5L8 1.5z" fill="currentColor" />
              </svg>
            </span>
            Nivonto
          </Link>
          {agentData && (
            <span className="rounded-full border border-line bg-surface px-3 py-1 text-[12px] text-muted">
              {agentData.agent_name} · {agentData.agent_type}
            </span>
          )}
        </div>
      </header>

      {error && (
        <div className="mx-auto mt-4 max-w-2xl rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] text-danger">
          ⚠ {error}
        </div>
      )}

      <AnimatePresence mode="wait">
        {step === STEP.DESCRIBE && (
          <DescribeStep key="describe" onSubmit={handleDescribe} />
        )}
        {step === STEP.BUILD && (
          <BuildStep key="build" agentData={agentData} />
        )}
        {step === STEP.QUESTIONS && agentData && (
          <QuestionsStep key="questions" agent={agentData} onSubmit={handleAnswers} />
        )}
        {step === STEP.CHAT && agentData && (
          <ChatStep key="chat" agent={agentData} answers={answers} />
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Step 1: Describe ─────────────────────────────────────────────────────────
function DescribeStep({ onSubmit }) {
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);

  async function handle(e) {
    e.preventDefault();
    if (!value.trim() || loading) return;
    setLoading(true);
    await onSubmit(value.trim());
    setLoading(false);
  }

  return (
    <motion.div
      key="describe"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      className="mx-auto flex min-h-[80vh] max-w-2xl flex-col items-center justify-center px-5 text-center"
    >
      <span className="mb-4 inline-block rounded-full border border-line bg-surface px-3 py-1 text-[11px] font-mono uppercase tracking-widest text-muted">
        Build your agent
      </span>
      <h1 className="mb-4 text-4xl font-semibold tracking-tight text-fg">
        What should your agent do?
      </h1>
      <p className="mb-10 text-[16px] text-muted">
        Describe it in plain English. We&apos;ll build a personalised AI agent for you in seconds.
      </p>

      <form onSubmit={handle} className="w-full">
        <textarea
          className="w-full rounded-xl border border-line bg-surface/60 px-4 py-3 text-[15px] text-fg placeholder:text-dim focus:border-accent focus:outline-none resize-none"
          rows={3}
          placeholder="e.g. I want a finance agent that tracks my spending and tells me where I'm losing money..."
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handle(e); }
          }}
        />
        <button
          type="submit"
          disabled={!value.trim() || loading}
          className="mt-4 w-full rounded-xl bg-accent px-6 py-3 text-[15px] font-medium text-white transition-all hover:bg-accent-600 disabled:opacity-40"
        >
          {loading ? "Creating…" : "Create my agent →"}
        </button>
      </form>

      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {[
          "Finance agent to track expenses",
          "Research agent for AI startups",
          "Outreach agent for cold emails",
        ].map((ex) => (
          <button
            key={ex}
            onClick={() => setValue(ex)}
            className="rounded-full border border-line bg-surface px-3 py-1.5 text-[12px] text-muted transition-colors hover:border-line-hi hover:text-fg"
          >
            {ex}
          </button>
        ))}
      </div>
    </motion.div>
  );
}

// ─── Step 2: Building ─────────────────────────────────────────────────────────
function BuildStep({ agentData }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (current >= BUILD_STEPS.length) return;
    const t = setTimeout(() => setCurrent((v) => v + 1), 700);
    return () => clearTimeout(t);
  }, [current]);

  const done = agentData !== null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="mx-auto flex min-h-[80vh] max-w-lg flex-col items-center justify-center px-5"
    >
      <div className="mb-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10">
        <svg className="animate-spin-slow" width="28" height="28" viewBox="0 0 16 16" fill="none">
          <path d="M8 1.5L4 9h3.5L6 14.5l5-7H7.5L8 1.5z" fill="var(--color-accent)" />
        </svg>
      </div>
      <h2 className="mb-8 text-[22px] font-semibold text-fg">Building your agent…</h2>

      <div className="w-full space-y-3">
        {BUILD_STEPS.map((label, i) => {
          const isDone = i < current || done;
          const isActive = i === current && !done;
          return (
            <motion.div
              key={label}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.12 }}
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-[13px] transition-colors ${
                isDone
                  ? "border-accent/30 bg-accent/5 text-accent"
                  : isActive
                  ? "border-line-hi bg-surface text-fg"
                  : "border-line bg-surface/40 text-dim"
              }`}
            >
              <span className="text-[16px]">{isDone ? "✓" : isActive ? "⟳" : "○"}</span>
              {label}
              {isActive && <span className="ml-auto animate-pulse text-[10px] text-dim">···</span>}
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}

// ─── Step 3: Questions ────────────────────────────────────────────────────────
function QuestionsStep({ agent, onSubmit }) {
  const [answers, setAnswers] = useState(["", "", ""]);
  const [loading, setLoading] = useState(false);

  function setAnswer(i, val) {
    setAnswers((prev) => { const next = [...prev]; next[i] = val; return next; });
  }

  function handle(e) {
    e.preventDefault();
    if (answers.some((a) => !a.trim()) || loading) return;
    setLoading(true);
    onSubmit(answers.map((a) => a.trim()));
  }

  const typeColor = {
    finance: "text-warning", research: "text-accent", outreach: "text-[#7c3aed]",
    job_application: "text-[#06b6d4]", reddit_intel: "text-[#ff4500]",
    meeting_prep: "text-[#8b5cf6]", competitor_intel: "text-[#ec4899]",
    newsletter: "text-[#10b981]",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      className="mx-auto min-h-[80vh] max-w-2xl px-5 py-16"
    >
      <div className="mb-2 flex items-center gap-2">
        <span className={`text-[11px] font-mono uppercase tracking-widest ${typeColor[agent.agent_type] ?? "text-accent"}`}>
          {agent.agent_type} agent
        </span>
      </div>
      <h2 className="mb-1 text-3xl font-semibold text-fg">{agent.agent_name}</h2>
      <p className="mb-10 text-[15px] text-muted">{agent.agent_tagline}</p>

      <div className="mb-8 rounded-xl border border-line bg-surface/60 px-4 py-4 text-[14px] text-fg">
        <span className="text-dim text-[12px] font-mono uppercase tracking-wider">First message from your agent</span>
        <p className="mt-2">{agent.first_message}</p>
      </div>

      <form onSubmit={handle} className="space-y-6">
        <p className="text-[13px] text-muted">Answer these 3 questions so your agent can personalise itself for you:</p>
        {agent.questions.map((q, i) => (
          <div key={i}>
            <label className="mb-2 block text-[14px] font-medium text-fg">
              {i + 1}. {q}
            </label>
            <textarea
              className="w-full rounded-xl border border-line bg-surface/60 px-4 py-3 text-[14px] text-fg placeholder:text-dim focus:border-accent focus:outline-none resize-none"
              rows={2}
              placeholder="Your answer…"
              value={answers[i]}
              onChange={(e) => setAnswer(i, e.target.value)}
            />
          </div>
        ))}

        <button
          type="submit"
          disabled={answers.some((a) => !a.trim()) || loading}
          className="w-full rounded-xl bg-accent px-6 py-3 text-[15px] font-medium text-white transition-all hover:bg-accent-600 disabled:opacity-40"
        >
          {loading ? "Launching agent…" : "Launch my agent →"}
        </button>
      </form>
    </motion.div>
  );
}

// ─── Step 4: Chat + Type-specific panels ─────────────────────────────────────
function ChatStep({ agent, answers }) {
  const [messages, setMessages] = useState([
    { role: "assistant", content: agent.first_message },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sideData, setSideData] = useState(null);
  const scrollRef = useRef(null);

  // Auto-load type-specific data
  useEffect(() => {
    async function loadSideData() {
      try {
        if (agent.agent_type === "finance") {
          const d = await post("/api/finance-analysis", { answers });
          setSideData({ type: "finance", ...d });
        } else if (agent.agent_type === "research") {
          const d = await post("/api/research-brief", {
            topics: [answers[1] || answers[0]],
            role: answers[0] || "professional",
            depth: (answers[2] || "").toLowerCase().includes("deep") ? "deep" : "standard",
          });
          setSideData({ type: "research", ...d });
        } else if (agent.agent_type === "outreach") {
          setSideData({ type: "outreach" });
        } else {
          // New agent types — mark side panel as ready (chat-only)
          setSideData({ type: agent.agent_type });
        }
      } catch (e) {
        console.error("Side panel load error:", e);
        setSideData({ type: agent.agent_type });
      }
    }
    loadSideData();
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages]);

  async function send(e) {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setInput("");
    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    setLoading(true);

    try {
      const data = await post("/api/chat", {
        message: userMsg,
        agentName: agent.agent_name,
        agentType: agent.agent_type,
        userAnswers: answers,
        history,
      });
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch (e) {
      setMessages((prev) => [...prev, { role: "assistant", content: "Sorry, something went wrong. Try again." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="mx-auto grid max-w-6xl gap-4 px-5 py-6 lg:grid-cols-[1fr_380px]"
    >
      {/* Chat Panel */}
      <div className="flex h-[85vh] flex-col rounded-2xl border border-line bg-bg">
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/10 text-accent font-bold text-[14px]">
            {agent.agent_name[0]}
          </div>
          <div>
            <div className="text-[14px] font-semibold text-fg">{agent.agent_name}</div>
            <div className="text-[11px] text-muted">{agent.agent_tagline}</div>
          </div>
          <span className="ml-auto flex items-center gap-1.5 text-[11px] text-success">
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
            Live
          </span>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-[14px] leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "bg-accent text-white rounded-br-sm"
                    : "bg-surface border border-line text-fg rounded-bl-sm"
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl rounded-bl-sm border border-line bg-surface px-4 py-3 text-[14px] text-muted">
                <span className="animate-pulse">Thinking…</span>
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <form onSubmit={send} className="border-t border-line px-4 py-3 flex gap-2">
          <input
            className="flex-1 rounded-xl border border-line bg-surface/60 px-4 py-2.5 text-[14px] text-fg placeholder:text-dim focus:border-accent focus:outline-none"
            placeholder={`Message ${agent.agent_name}…`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="rounded-xl bg-accent px-4 py-2.5 text-[13px] font-medium text-white hover:bg-accent-600 disabled:opacity-40 transition-all"
          >
            Send
          </button>
        </form>
      </div>

      {/* Side Panel */}
      <div className="space-y-4">
        {!sideData && (
          <div className="rounded-2xl border border-line bg-surface/40 p-5 text-center text-[13px] text-muted animate-pulse">
            Loading agent data…
          </div>
        )}
        {sideData?.type === "finance" && <FinancePanel data={sideData} />}
        {sideData?.type === "research" && <ResearchPanel data={sideData} />}
        {sideData?.type === "outreach" && (
          <OutreachPanel answers={answers} agentName={agent.agent_name} />
        )}
      </div>
    </motion.div>
  );
}

// ─── Finance Panel ────────────────────────────────────────────────────────────
function FinancePanel({ data }) {
  const colors = ["#00E599", "#f59e0b", "#ef4444", "#7c3aed", "#6366f1"];
  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-line bg-bg p-5">
        <h3 className="mb-4 text-[13px] font-semibold text-fg">Spending Breakdown</h3>
        <div className="space-y-2.5">
          {data.chart.labels.map((label, i) => (
            <div key={label}>
              <div className="mb-1 flex justify-between text-[12px]">
                <span className="text-muted">{label}</span>
                <span className="font-mono text-fg">{data.chart.percentages[i]}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${data.chart.percentages[i]}%` }}
                  transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: i * 0.1 }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: colors[i] }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-bg p-5">
        <h3 className="mb-3 text-[13px] font-semibold text-fg">Key Insights</h3>
        <div className="space-y-3">
          {data.insights.map((insight, i) => {
            const severityColor = { high: "text-danger border-danger/30 bg-danger/5", medium: "text-warning border-warning/30 bg-warning/5", low: "text-accent border-accent/30 bg-accent/5" };
            return (
              <div key={i} className={`rounded-xl border px-3 py-2.5 ${severityColor[insight.severity] || "border-line bg-surface/40"}`}>
                <div className="flex items-center gap-1.5 text-[12px] font-medium text-fg">
                  {insight.emoji && <span>{insight.emoji}</span>}
                  {insight.title}
                  {insight.severity && (
                    <span className={`ml-auto rounded-full px-2 py-0.5 text-[9px] font-mono uppercase ${severityColor[insight.severity] || ""}`}>
                      {insight.severity}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[11px] text-muted">{insight.description}</div>
              </div>
            );
          })}
        </div>
      </div>

      {data.quickWin && (
        <div className="rounded-2xl border border-accent/30 bg-accent/5 p-5">
          <h3 className="mb-2 text-[13px] font-semibold text-accent">⚡ Quick Win</h3>
          <p className="text-[12px] text-fg leading-relaxed">{data.quickWin.action}</p>
          <div className="mt-3 flex gap-3">
            <div className="rounded-lg border border-line bg-bg px-3 py-1.5 text-center">
              <div className="text-[10px] text-muted">Est. Saving</div>
              <div className="text-[13px] font-semibold text-accent">{data.quickWin.estimatedSaving}</div>
            </div>
            <div className="rounded-lg border border-line bg-bg px-3 py-1.5 text-center">
              <div className="text-[10px] text-muted">Time</div>
              <div className="text-[13px] font-semibold text-fg">{data.quickWin.timeToComplete}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Research Panel ───────────────────────────────────────────────────────────
function ResearchPanel({ data }) {
  if (!data.articles) {
    return (
      <div className="rounded-2xl border border-danger/30 bg-danger/5 p-5 text-center text-[13px] text-danger">
        Failed to load research data.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {data.bigTheme && (
        <div className="rounded-2xl border border-accent/30 bg-accent/5 p-5">
          <span className="text-[10px] font-mono text-accent uppercase tracking-wider">Today&apos;s Big Theme</span>
          <h3 className="mt-1.5 text-[14px] font-semibold text-fg leading-snug">{data.bigTheme.title}</h3>
          <p className="mt-1.5 text-[12px] text-muted leading-relaxed">{data.bigTheme.summary}</p>
        </div>
      )}
      <div className="rounded-2xl border border-line bg-bg p-5">
        <h3 className="mb-4 text-[13px] font-semibold text-fg">Live Articles</h3>
        <div className="space-y-3">
          {data.articles.map((a, i) => (
            <a
              key={i}
              href={a.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-xl border border-line bg-surface/40 px-3 py-3 transition-colors hover:border-line-hi"
            >
              <div className="text-[12px] font-medium text-fg leading-snug">{a.headline}</div>
              <div className="mt-1 text-[11px] text-muted line-clamp-2">{a.summary || a.snippet}</div>
              {a.whyItMattersToYou && (
                <div className="mt-1.5 text-[11px] text-accent line-clamp-2">→ {a.whyItMattersToYou}</div>
              )}
              {a.hotTake && (
                <div className="mt-1 text-[11px] text-warning line-clamp-1">🔥 {a.hotTake}</div>
              )}
              <div className="mt-1.5 text-[10px] font-mono text-dim">{a.timeAgo || a.time}</div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Outreach Panel ───────────────────────────────────────────────────────────
function OutreachPanel({ answers, agentName }) {
  const [form, setForm] = useState({ targetName: "", targetCompany: "", userGoal: "" });
  const [email, setEmail] = useState(null);
  const [sendForm, setSendForm] = useState({ toEmail: "" });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sendLoading, setSendLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  function setField(k, v) { setForm((p) => ({ ...p, [k]: v })); }

  async function generate(e) {
    e.preventDefault();
    if (!form.targetName || !form.targetCompany || !form.userGoal) return;
    setLoading(true);
    try {
      const data = await post("/api/generate-email", { ...form, userAnswers: answers });
      setEmail(data);
    } catch (err) {
      alert("Email generation failed: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function sendEmail(e) {
    e.preventDefault();
    if (!sendForm.toEmail || !email) return;
    setSendLoading(true);
    try {
      await post("/api/send-email", {
        toEmail: sendForm.toEmail,
        subject: email.subjects ? email.subjects[0] : email.subject,
        body: email.body,
        fromName: agentName,
      });
      setSent(true);
    } catch (err) {
      alert("Send failed: " + err.message);
    } finally {
      setSendLoading(false);
    }
  }

  function copy() {
    const subj = email.subjects ? email.subjects[0] : email.subject;
    navigator.clipboard.writeText(`Subject: ${subj}\n\n${email.body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-3">
      {!email ? (
        <div className="rounded-2xl border border-line bg-bg p-5">
          <h3 className="mb-4 text-[13px] font-semibold text-fg">Generate Cold Email</h3>
          <form onSubmit={generate} className="space-y-3">
            {[
              { key: "targetName", label: "Target person's name" },
              { key: "targetCompany", label: "Their company" },
              { key: "userGoal", label: "Your goal (e.g. book a call)" },
            ].map(({ key, label }) => (
              <div key={key}>
                <label className="mb-1 block text-[11px] text-muted">{label}</label>
                <input
                  className="w-full rounded-lg border border-line bg-surface/60 px-3 py-2 text-[13px] text-fg focus:border-accent focus:outline-none"
                  value={form[key]}
                  onChange={(e) => setField(key, e.target.value)}
                  placeholder={label}
                />
              </div>
            ))}
            <button
              type="submit"
              disabled={!form.targetName || !form.targetCompany || !form.userGoal || loading}
              className="w-full rounded-xl bg-accent px-4 py-2.5 text-[13px] font-medium text-white hover:bg-accent-600 disabled:opacity-40 transition-all"
            >
              {loading ? "Generating…" : "Generate email →"}
            </button>
          </form>
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-bg p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[13px] font-semibold text-fg">Generated Email</h3>
            <div className="flex gap-2">
              <button onClick={copy} className="rounded-lg border border-line px-2.5 py-1 text-[11px] text-muted hover:text-fg">
                {copied ? "Copied!" : "Copy"}
              </button>
              <button onClick={() => { setEmail(null); setSent(false); }} className="rounded-lg border border-line px-2.5 py-1 text-[11px] text-muted hover:text-fg">
                Redo
              </button>
            </div>
          </div>
          <div className="mb-3 rounded-lg bg-surface/60 border border-line px-3 py-2">
            <span className="text-[10px] font-mono text-dim uppercase tracking-wider">Subject</span>
            {email.subjects ? (
              email.subjects.map((s, si) => (
                <p key={si} className={`mt-0.5 text-[12px] font-medium ${si === 0 ? 'text-fg' : 'text-muted'}`}>{si > 0 ? `Alt ${si + 1}: ` : ''}{s}</p>
              ))
            ) : (
              <p className="mt-0.5 text-[12px] font-medium text-fg">{email.subject}</p>
            )}
          </div>
          <div className="rounded-lg bg-surface/60 border border-line px-3 py-3 text-[12px] leading-relaxed text-muted whitespace-pre-wrap">
            {email.body}
          </div>

          {!sent ? (
            <form onSubmit={sendEmail} className="mt-4 flex gap-2">
              <input
                type="email"
                className="flex-1 rounded-lg border border-line bg-surface/60 px-3 py-2 text-[13px] text-fg focus:border-accent focus:outline-none"
                placeholder="Send to email address"
                value={sendForm.toEmail}
                onChange={(e) => setSendForm({ toEmail: e.target.value })}
              />
              <button
                type="submit"
                disabled={!sendForm.toEmail || sendLoading}
                className="rounded-xl bg-accent px-3 py-2 text-[12px] font-medium text-white hover:bg-accent-600 disabled:opacity-40"
              >
                {sendLoading ? "…" : "Send"}
              </button>
            </form>
          ) : (
            <div className="mt-4 rounded-xl border border-success/30 bg-success/10 px-3 py-2 text-[12px] text-success">
              ✓ Email sent successfully!
            </div>
          )}
        </div>
      )}
    </div>
  );
}
