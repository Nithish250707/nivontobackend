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
  const [focusedIndex, setFocusedIndex] = useState(-1);

  function setAnswer(i, val) {
    setAnswers((prev) => { const next = [...prev]; next[i] = val; return next; });
  }

  function handle(e) {
    e.preventDefault();
    if (answers.some((a) => !a.trim()) || loading) return;
    setLoading(true);
    onSubmit(answers.map((a) => a.trim()));
  }

  const filledCount = answers.filter((a) => a.trim()).length;
  const progress = (filledCount / 3) * 100;
  const allFilled = filledCount === 3;

  const typeConfig = {
    finance: { color: "text-amber-400", bg: "from-amber-500/20 to-amber-600/5", border: "border-amber-500/20", icon: "💰" },
    research: { color: "text-accent", bg: "from-accent/20 to-accent/5", border: "border-accent/20", icon: "🔬" },
    outreach: { color: "text-violet-400", bg: "from-violet-500/20 to-violet-600/5", border: "border-violet-500/20", icon: "📧" },
    job_application: { color: "text-cyan-400", bg: "from-cyan-500/20 to-cyan-600/5", border: "border-cyan-500/20", icon: "💼" },
    reddit_intel: { color: "text-orange-400", bg: "from-orange-500/20 to-orange-600/5", border: "border-orange-500/20", icon: "🔍" },
    meeting_prep: { color: "text-purple-400", bg: "from-purple-500/20 to-purple-600/5", border: "border-purple-500/20", icon: "🤝" },
    competitor_intel: { color: "text-pink-400", bg: "from-pink-500/20 to-pink-600/5", border: "border-pink-500/20", icon: "⚔️" },
    newsletter: { color: "text-emerald-400", bg: "from-emerald-500/20 to-emerald-600/5", border: "border-emerald-500/20", icon: "📰" },
  };
  const tc = typeConfig[agent.agent_type] ?? typeConfig.research;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="relative min-h-[90vh] overflow-hidden"
    >
      {/* ── Ambient background orbs ── */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 -left-32 h-[500px] w-[500px] rounded-full bg-accent/[0.07] blur-[120px] animate-drift-slow" />
        <div className="absolute -bottom-40 -right-40 h-[400px] w-[400px] rounded-full bg-violet-500/[0.05] blur-[100px] animate-drift-slower" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[300px] w-[300px] rounded-full bg-accent/[0.03] blur-[80px]" />
      </div>

      <div className="mx-auto max-w-2xl px-5 py-12 md:py-16">
        {/* ── Agent Identity Header ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mb-8"
        >
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-accent/20 to-accent/5 border border-accent/10 text-lg">
              {tc.icon}
            </span>
            <div>
              <span className={`text-[10px] font-mono uppercase tracking-[0.2em] ${tc.color}`}>
                {agent.agent_type.replace(/_/g, " ")} agent
              </span>
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-fg leading-tight">
                {agent.agent_name}
              </h2>
            </div>
          </div>
          <p className="text-[15px] text-muted/80 leading-relaxed max-w-lg">{agent.agent_tagline}</p>
        </motion.div>

        {/* ── First Message Card (glassmorphism) ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className={`group relative mb-10 overflow-hidden rounded-2xl border ${tc.border} bg-gradient-to-br ${tc.bg} backdrop-blur-sm`}
        >
          {/* Scan line effect */}
          <div className="absolute inset-0 overflow-hidden opacity-30">
            <div className="h-full w-[40%] bg-gradient-to-r from-transparent via-white/[0.04] to-transparent animate-scan" />
          </div>
          <div className="relative px-5 py-5">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent/20">
                <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse-dot" />
              </span>
              <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-muted">
                First message from your agent
              </span>
            </div>
            <p className="text-[14px] md:text-[15px] text-fg/90 leading-relaxed">{agent.first_message}</p>
          </div>
        </motion.div>

        {/* ── Progress Bar ── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12px] text-muted">
              Personalisation progress
            </span>
            <span className="text-[12px] font-mono text-muted">
              {filledCount}/3 answered
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface border border-line/50">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-accent to-accent-400"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
        </motion.div>

        {/* ── Questions Form ── */}
        <form onSubmit={handle} className="space-y-5">
          {agent.questions.map((q, i) => {
            const isFilled = answers[i]?.trim().length > 0;
            const isFocused = focusedIndex === i;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.35 + i * 0.1, ease: [0.16, 1, 0.3, 1] }}
                className={`group relative overflow-hidden rounded-2xl border transition-all duration-300 ${
                  isFocused
                    ? "border-accent/40 bg-surface/80 shadow-[0_0_30px_-12px_rgba(0,229,153,0.15)]"
                    : isFilled
                    ? "border-accent/20 bg-surface/60"
                    : "border-line bg-surface/40 hover:border-line-hi"
                }`}
              >
                {/* Accent glow line on top when focused */}
                <div className={`absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-accent to-transparent transition-opacity duration-300 ${isFocused ? "opacity-100" : "opacity-0"}`} />
                
                <div className="px-5 py-4">
                  <div className="mb-3 flex items-center gap-3">
                    <span className={`flex h-7 w-7 items-center justify-center rounded-lg text-[12px] font-bold transition-colors duration-300 ${
                      isFilled
                        ? "bg-accent/15 text-accent"
                        : "bg-line/50 text-dim"
                    }`}>
                      {isFilled ? "✓" : i + 1}
                    </span>
                    <label className="text-[14px] font-medium text-fg/90 leading-snug flex-1">
                      {q}
                    </label>
                  </div>
                  <textarea
                    className="w-full rounded-xl border-0 bg-transparent px-0 py-0 text-[14px] text-fg placeholder:text-dim/60 focus:outline-none resize-none transition-colors"
                    rows={2}
                    placeholder="Type your answer…"
                    value={answers[i]}
                    onChange={(e) => setAnswer(i, e.target.value)}
                    onFocus={() => setFocusedIndex(i)}
                    onBlur={() => setFocusedIndex(-1)}
                  />
                </div>
              </motion.div>
            );
          })}

          {/* ── Submit Button ── */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            <button
              type="submit"
              disabled={!allFilled || loading}
              className={`group relative w-full overflow-hidden rounded-2xl px-6 py-4 text-[15px] font-semibold transition-all duration-300 ${
                allFilled
                  ? "bg-accent text-[#050505] shadow-[0_0_40px_-10px_rgba(0,229,153,0.4)] hover:shadow-[0_0_50px_-8px_rgba(0,229,153,0.5)] hover:scale-[1.01] active:scale-[0.99]"
                  : "bg-surface border border-line text-dim cursor-not-allowed"
              }`}
            >
              {/* Shimmer effect on button */}
              {allFilled && !loading && (
                <span className="absolute inset-0 overflow-hidden">
                  <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.12] to-transparent animate-scan" />
                </span>
              )}
              <span className="relative flex items-center justify-center gap-2">
                {loading ? (
                  <>
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-20" />
                      <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                    </svg>
                    Launching agent…
                  </>
                ) : (
                  <>
                    Launch my agent
                    <svg className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" viewBox="0 0 16 16" fill="none">
                      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </>
                )}
              </span>
            </button>

            {!allFilled && (
              <p className="mt-3 text-center text-[12px] text-dim">
                Answer all 3 questions to continue
              </p>
            )}
          </motion.div>
        </form>
      </div>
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
  const [inputFocused, setInputFocused] = useState(false);
  const scrollRef = useRef(null);

  const typeConfig = {
    finance: { icon: "💰", gradient: "from-amber-500/20 to-amber-600/5" },
    research: { icon: "🔬", gradient: "from-accent/20 to-accent/5" },
    outreach: { icon: "📧", gradient: "from-violet-500/20 to-violet-600/5" },
    job_application: { icon: "💼", gradient: "from-cyan-500/20 to-cyan-600/5" },
    reddit_intel: { icon: "🔍", gradient: "from-orange-500/20 to-orange-600/5" },
    meeting_prep: { icon: "🤝", gradient: "from-purple-500/20 to-purple-600/5" },
    competitor_intel: { icon: "⚔️", gradient: "from-pink-500/20 to-pink-600/5" },
    newsletter: { icon: "📰", gradient: "from-emerald-500/20 to-emerald-600/5" },
  };
  const tc = typeConfig[agent.agent_type] ?? typeConfig.research;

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
        } else if (agent.agent_type === "job_application") {
          const d = await post("/api/job-application", {
            jobDescription: answers[0] || "",
            background: answers[1] || "",
            resumeBullets: answers[2] || undefined,
          });
          setSideData({ type: "job_application", ...d });
        } else if (agent.agent_type === "reddit_intel") {
          const d = await post("/api/reddit-intel", { topic: answers[0] || "" });
          setSideData({ type: "reddit_intel", ...d });
        } else if (agent.agent_type === "meeting_prep") {
          const d = await post("/api/meeting-prep", {
            company: answers[0] || "",
            purpose: answers[1] || "",
            userRole: answers[2] || "professional",
          });
          setSideData({ type: "meeting_prep", ...d });
        } else if (agent.agent_type === "competitor_intel") {
          const d = await post("/api/competitor-intel", {
            productDescription: answers[0] || "",
            targetMarket: answers[1] || "",
            knownCompetitors: answers[2] || undefined,
          });
          setSideData({ type: "competitor_intel", ...d });
        } else if (agent.agent_type === "newsletter") {
          const d = await post("/api/newsletter", {
            interests: (answers[0] || "").split(",").map((s) => s.trim()).filter(Boolean),
            profession: answers[1] || "professional",
            email: answers[2] || "user@example.com",
          });
          setSideData({ type: "newsletter", ...d });
        } else {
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
      className="relative min-h-screen overflow-hidden"
    >
      {/* ── Ambient background ── */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 -left-40 h-[500px] w-[500px] rounded-full bg-accent/[0.04] blur-[140px] animate-drift-slow" />
        <div className="absolute -bottom-32 -right-32 h-[400px] w-[400px] rounded-full bg-violet-500/[0.03] blur-[120px] animate-drift-slower" />
      </div>

      <div className="mx-auto grid max-w-[1280px] gap-5 px-5 py-6 lg:grid-cols-[1fr_400px]">
        {/* ═══════════ Chat Panel ═══════════ */}
        <div className="flex h-[88vh] flex-col overflow-hidden rounded-2xl border border-line/60 bg-bg/80 backdrop-blur-sm shadow-[0_0_80px_-20px_rgba(0,0,0,0.5)]">

          {/* ── Chat Header ── */}
          <div className="relative flex items-center gap-3.5 border-b border-line/60 px-5 py-4">
            {/* Subtle header gradient */}
            <div className={`absolute inset-0 bg-gradient-to-r ${tc.gradient} opacity-40`} />
            <div className="relative flex items-center gap-3.5 flex-1">
              <div className="relative">
                <div className={`flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br ${tc.gradient} border border-white/[0.06] text-lg`}>
                  {tc.icon}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-bg bg-success">
                  <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse-dot" />
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[14px] font-semibold text-fg truncate">{agent.agent_name}</div>
                <div className="text-[11px] text-muted/70 truncate">{agent.agent_tagline}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-success/20 bg-success/10 px-2.5 py-1 text-[10px] font-mono uppercase tracking-widest text-success">
                  Live
                </span>
              </div>
            </div>
          </div>

          {/* ── Messages Area ── */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-6 space-y-5 scrollbar-thin">
            {messages.map((m, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {/* Agent avatar */}
                {m.role === "assistant" && (
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${tc.gradient} border border-white/[0.05] text-sm mt-1`}>
                    {tc.icon}
                  </div>
                )}
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-3 text-[14px] leading-relaxed whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-accent text-[#050505] rounded-br-md shadow-[0_2px_20px_-4px_rgba(0,229,153,0.25)]"
                      : "bg-surface/80 border border-line/60 text-fg/90 rounded-bl-md backdrop-blur-sm"
                  }`}
                >
                  {m.content}
                </div>
              </motion.div>
            ))}

            {/* Typing indicator */}
            {loading && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3 items-end"
              >
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${tc.gradient} border border-white/[0.05] text-sm`}>
                  {tc.icon}
                </div>
                <div className="rounded-2xl rounded-bl-md border border-line/60 bg-surface/80 px-5 py-4 backdrop-blur-sm">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-muted/60 animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="h-2 w-2 rounded-full bg-muted/60 animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="h-2 w-2 rounded-full bg-muted/60 animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* ── Input Bar ── */}
          <div className="relative border-t border-line/40 bg-surface/30 backdrop-blur-sm px-4 py-3.5">
            {/* Focus glow */}
            <div className={`absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-accent to-transparent transition-opacity duration-300 ${inputFocused ? "opacity-100" : "opacity-0"}`} />
            <form onSubmit={send} className="flex items-center gap-3">
              <div className="relative flex-1">
                <input
                  className="w-full rounded-xl border border-line/60 bg-bg/60 px-4 py-3 pr-10 text-[14px] text-fg placeholder:text-dim/50 focus:border-accent/40 focus:outline-none focus:shadow-[0_0_20px_-8px_rgba(0,229,153,0.15)] transition-all duration-200"
                  placeholder={`Message ${agent.agent_name}…`}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                />
              </div>
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className={`group flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all duration-200 ${
                  input.trim() && !loading
                    ? "bg-accent text-[#050505] shadow-[0_0_20px_-4px_rgba(0,229,153,0.3)] hover:shadow-[0_0_25px_-2px_rgba(0,229,153,0.4)] hover:scale-105 active:scale-95"
                    : "bg-surface/60 border border-line/60 text-dim cursor-not-allowed"
                }`}
              >
                <svg className="h-4.5 w-4.5 transition-transform duration-200 group-hover:translate-x-0.5" viewBox="0 0 20 20" fill="none">
                  <path d="M4 10h12M12 5l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </form>
          </div>
        </div>

        {/* ═══════════ Side Panel ═══════════ */}
        <div className="space-y-4 lg:max-h-[88vh] lg:overflow-y-auto lg:scrollbar-thin">
          {!sideData && (
            <div className="rounded-2xl border border-line/60 bg-surface/30 backdrop-blur-sm p-8 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10">
                <svg className="h-5 w-5 animate-spin text-accent" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="opacity-20" />
                  <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
              </div>
              <p className="text-[13px] text-muted">Preparing agent tools…</p>
            </div>
          )}
          {sideData?.type === "finance" && <FinancePanel data={sideData} />}
          {sideData?.type === "research" && <ResearchPanel data={sideData} />}
          {sideData?.type === "outreach" && (
            <OutreachPanel answers={answers} agentName={agent.agent_name} />
          )}
          {sideData?.type === "job_application" && <JobApplicationPanel data={sideData} />}
          {sideData?.type === "reddit_intel" && <RedditIntelPanel data={sideData} />}
          {sideData?.type === "meeting_prep" && <MeetingPrepPanel data={sideData} />}
          {sideData?.type === "competitor_intel" && <CompetitorIntelPanel data={sideData} />}
          {sideData?.type === "newsletter" && <NewsletterPanel data={sideData} />}
        </div>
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
  const [tone, setTone] = useState("professional");
  const [emailType, setEmailType] = useState("cold_intro");
  const [email, setEmail] = useState(null);
  const [sendForm, setSendForm] = useState({ toEmail: "" });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sendLoading, setSendLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(0);
  const [buildStep, setBuildStep] = useState(0);

  function setField(k, v) { setForm((p) => ({ ...p, [k]: v })); }

  const allFilled = form.targetName.trim() && form.targetCompany.trim() && form.userGoal.trim();

  async function generate(e) {
    e.preventDefault();
    if (!allFilled) return;
    setLoading(true);
    setBuildStep(0);

    // Simulate pipeline steps
    const stepTimer = setInterval(() => {
      setBuildStep((s) => {
        if (s >= 2) { clearInterval(stepTimer); return s; }
        return s + 1;
      });
    }, 1200);

    try {
      const data = await post("/api/generate-email", {
        ...form,
        userAnswers: [...answers, `Tone: ${tone}`, `Type: ${emailType}`],
      });
      clearInterval(stepTimer);
      setBuildStep(3);
      await new Promise((r) => setTimeout(r, 400));
      setEmail(data);
      setSelectedSubject(0);
    } catch (err) {
      clearInterval(stepTimer);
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
        subject: email.subjects ? email.subjects[selectedSubject] || email.subjects[0] : email.subject,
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
    const subj = email.subjects ? email.subjects[selectedSubject] || email.subjects[0] : email.subject;
    navigator.clipboard.writeText(`Subject: ${subj}\n\n${email.body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // Metrics
  const wordCount = email?.body ? email.body.split(/\s+/).filter(Boolean).length : 0;
  const readTime = Math.max(1, Math.ceil(wordCount / 200));

  const tones = [
    { id: "professional", label: "Professional", emoji: "💼" },
    { id: "casual", label: "Casual", emoji: "👋" },
    { id: "bold", label: "Bold", emoji: "🔥" },
  ];

  const emailTypes = [
    { id: "cold_intro", label: "Cold Intro" },
    { id: "follow_up", label: "Follow-up" },
    { id: "meeting_request", label: "Meeting Ask" },
  ];

  const pipelineSteps = [
    { label: "Researching company", icon: "🔍" },
    { label: "Finding personalization hooks", icon: "🎯" },
    { label: "Writing email", icon: "✍️" },
  ];

  return (
    <div className="space-y-3">
      <AnimatePresence mode="wait">
        {!email ? (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="space-y-3"
          >
            {/* ── Target Section ── */}
            <div className="rounded-2xl border border-line/60 bg-bg/80 backdrop-blur-sm overflow-hidden">
              <div className="px-4 pt-4 pb-1">
                <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-dim">Target</span>
              </div>
              <div className="px-4 pb-4 grid grid-cols-2 gap-2">
                <div>
                  <input
                    className="w-full rounded-lg border border-line/50 bg-surface/40 px-3 py-2 text-[12px] text-fg placeholder:text-dim/40 focus:border-accent/40 focus:outline-none transition-all"
                    value={form.targetName}
                    onChange={(e) => setField("targetName", e.target.value)}
                    placeholder="Name"
                  />
                </div>
                <div>
                  <input
                    className="w-full rounded-lg border border-line/50 bg-surface/40 px-3 py-2 text-[12px] text-fg placeholder:text-dim/40 focus:border-accent/40 focus:outline-none transition-all"
                    value={form.targetCompany}
                    onChange={(e) => setField("targetCompany", e.target.value)}
                    placeholder="Company"
                  />
                </div>
              </div>
            </div>

            {/* ── Goal + Config ── */}
            <div className="rounded-2xl border border-line/60 bg-bg/80 backdrop-blur-sm overflow-hidden">
              <div className="px-4 pt-4 pb-2">
                <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-dim">Goal</span>
                <input
                  className="mt-1.5 w-full rounded-lg border border-line/50 bg-surface/40 px-3 py-2 text-[12px] text-fg placeholder:text-dim/40 focus:border-accent/40 focus:outline-none transition-all"
                  value={form.userGoal}
                  onChange={(e) => setField("userGoal", e.target.value)}
                  placeholder="e.g. Book a 15-min demo call"
                />
              </div>

              {/* Tone selector */}
              <div className="px-4 pt-3 pb-2">
                <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-dim">Tone</span>
                <div className="mt-1.5 flex gap-1.5">
                  {tones.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTone(t.id)}
                      className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-all duration-200 ${
                        tone === t.id
                          ? "bg-accent/15 text-accent border border-accent/30"
                          : "bg-surface/40 text-muted/70 border border-transparent hover:text-fg hover:bg-surface/60"
                      }`}
                    >
                      <span className="text-[12px]">{t.emoji}</span>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Email type selector */}
              <div className="px-4 pt-2 pb-4">
                <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-dim">Type</span>
                <div className="mt-1.5 flex gap-1.5">
                  {emailTypes.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setEmailType(t.id)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-all duration-200 ${
                        emailType === t.id
                          ? "bg-violet-500/15 text-violet-400 border border-violet-500/30"
                          : "bg-surface/40 text-muted/70 border border-transparent hover:text-fg hover:bg-surface/60"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* ── Generate Button or Pipeline ── */}
            {!loading ? (
              <button
                onClick={generate}
                disabled={!allFilled}
                className={`group relative w-full overflow-hidden rounded-2xl px-4 py-3.5 text-[13px] font-semibold transition-all duration-300 ${
                  allFilled
                    ? "bg-gradient-to-r from-violet-500 to-violet-600 text-white shadow-[0_4px_24px_-4px_rgba(124,58,237,0.4)] hover:shadow-[0_4px_32px_-2px_rgba(124,58,237,0.5)] hover:scale-[1.01] active:scale-[0.99]"
                    : "bg-surface/60 border border-line/60 text-dim cursor-not-allowed"
                }`}
              >
                {allFilled && (
                  <span className="absolute inset-0 overflow-hidden">
                    <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.08] to-transparent animate-scan" />
                  </span>
                )}
                <span className="relative flex items-center justify-center gap-2">
                  Generate email
                  <svg className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" viewBox="0 0 16 16" fill="none">
                    <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </button>
            ) : (
              <div className="rounded-2xl border border-line/60 bg-bg/80 backdrop-blur-sm p-4 space-y-2.5">
                {pipelineSteps.map((step, i) => {
                  const isDone = i < buildStep;
                  const isActive = i === buildStep;
                  return (
                    <motion.div
                      key={step.label}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.15 }}
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[12px] transition-all duration-300 ${
                        isDone
                          ? "text-accent"
                          : isActive
                          ? "text-fg bg-surface/40"
                          : "text-dim/50"
                      }`}
                    >
                      <span className="text-[13px] w-5 text-center">
                        {isDone ? "✓" : isActive ? step.icon : "○"}
                      </span>
                      <span className={isDone ? "line-through opacity-60" : ""}>{step.label}</span>
                      {isActive && <span className="ml-auto h-1 w-1 rounded-full bg-accent animate-pulse" />}
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="space-y-3"
          >
            {/* ── Email Preview ── */}
            <div className="overflow-hidden rounded-2xl border border-line/60 bg-bg/80 backdrop-blur-sm">
              {/* Actions bar */}
              <div className="flex items-center justify-between border-b border-line/30 px-4 py-2.5">
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-semibold text-fg">Email Preview</span>
                  <div className="flex items-center gap-2 text-[10px] text-dim font-mono">
                    <span>{wordCount} words</span>
                    <span className="text-line">·</span>
                    <span>{readTime} min read</span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={copy}
                    className={`rounded-md px-2 py-1 text-[10px] font-medium transition-all ${
                      copied
                        ? "bg-success/10 text-success"
                        : "text-muted hover:text-fg hover:bg-surface/60"
                    }`}
                  >
                    {copied ? "✓ Copied" : "Copy"}
                  </button>
                  <button
                    onClick={() => { setEmail(null); setSent(false); }}
                    className="rounded-md px-2 py-1 text-[10px] font-medium text-muted hover:text-fg hover:bg-surface/60 transition-all"
                  >
                    Redo
                  </button>
                </div>
              </div>

              {/* Subject alternatives */}
              {email.subjects && email.subjects.length > 1 && (
                <div className="border-b border-line/30 px-4 py-2.5">
                  <span className="text-[9px] font-mono uppercase tracking-[0.15em] text-dim block mb-1.5">Subject line</span>
                  <div className="space-y-1">
                    {email.subjects.map((s, si) => (
                      <button
                        key={si}
                        onClick={() => setSelectedSubject(si)}
                        className={`w-full text-left rounded-lg px-2.5 py-1.5 text-[12px] transition-all duration-150 ${
                          selectedSubject === si
                            ? "bg-accent/10 text-fg border border-accent/20"
                            : "text-muted/60 hover:text-muted hover:bg-surface/40 border border-transparent"
                        }`}
                      >
                        <span className={`inline-block w-3.5 text-[9px] font-mono text-dim mr-1 ${selectedSubject === si ? "text-accent" : ""}`}>
                          {selectedSubject === si ? "●" : `${si + 1}.`}
                        </span>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Single subject fallback */}
              {email.subjects && email.subjects.length === 1 && (
                <div className="border-b border-line/30 px-4 py-2.5">
                  <span className="text-[9px] font-mono uppercase tracking-[0.15em] text-dim block mb-1">Subject</span>
                  <p className="text-[12px] font-medium text-fg">{email.subjects[0]}</p>
                </div>
              )}
              {!email.subjects && email.subject && (
                <div className="border-b border-line/30 px-4 py-2.5">
                  <span className="text-[9px] font-mono uppercase tracking-[0.15em] text-dim block mb-1">Subject</span>
                  <p className="text-[12px] font-medium text-fg">{email.subject}</p>
                </div>
              )}

              {/* Opening fact */}
              {email.openingFact && (
                <div className="border-b border-line/20 mx-4 py-2.5">
                  <div className="flex items-start gap-2 rounded-lg bg-accent/[0.06] border border-accent/10 px-3 py-2">
                    <span className="text-[11px] mt-0.5">🔍</span>
                    <div>
                      <span className="text-[9px] font-mono uppercase tracking-wider text-accent/70 block">Research hook</span>
                      <p className="text-[11px] text-fg/70 leading-relaxed mt-0.5">{email.openingFact}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Body */}
              <div className="px-4 py-3.5">
                <p className="text-[12px] leading-[1.75] text-fg/80 whitespace-pre-wrap">{email.body}</p>
              </div>
            </div>

            {/* ── Send Section ── */}
            {!sent ? (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="rounded-2xl border border-line/60 bg-bg/80 backdrop-blur-sm overflow-hidden"
              >
                <form onSubmit={sendEmail} className="flex items-center gap-0">
                  <input
                    type="email"
                    className="flex-1 bg-transparent px-4 py-3 text-[12px] text-fg placeholder:text-dim/40 focus:outline-none"
                    placeholder="Enter recipient email…"
                    value={sendForm.toEmail}
                    onChange={(e) => setSendForm({ toEmail: e.target.value })}
                  />
                  <button
                    type="submit"
                    disabled={!sendForm.toEmail || sendLoading}
                    className={`m-1.5 flex items-center gap-1.5 rounded-xl px-4 py-2 text-[11px] font-semibold transition-all duration-200 ${
                      sendForm.toEmail && !sendLoading
                        ? "bg-accent text-[#050505] hover:scale-[1.02] active:scale-[0.98]"
                        : "bg-surface/40 text-dim cursor-not-allowed"
                    }`}
                  >
                    {sendLoading ? (
                      <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="opacity-20" />
                        <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                      </svg>
                    ) : (
                      <svg className="h-3 w-3" viewBox="0 0 16 16" fill="none">
                        <path d="M2 3l12 5-12 5V9l8-1-8-1V3z" fill="currentColor" />
                      </svg>
                    )}
                    Send
                  </button>
                </form>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-2xl border border-success/20 bg-success/[0.06] px-4 py-3 flex items-center gap-2.5"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-success/20">
                  <svg className="h-3 w-3 text-success" viewBox="0 0 16 16" fill="none">
                    <path d="M2 8l4 4 8-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <div>
                  <p className="text-[12px] font-semibold text-success">Sent</p>
                  <p className="text-[10px] text-success/50">Email delivered to {sendForm.toEmail}</p>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
// ─── Job Application Panel ───────────────────────────────────────────────────
function JobApplicationPanel({ data }) {
  if (!data) return null;
  return (
    <div className="space-y-4">
      {/* Match Score */}
      <div className="rounded-2xl border border-line bg-bg p-5 flex items-center justify-between">
        <div>
          <h3 className="text-[13px] font-semibold text-fg">Match Score</h3>
          <p className="mt-1 text-[12px] text-muted max-w-[200px]">{data.matchReason}</p>
        </div>
        <div className="flex h-16 w-16 items-center justify-center rounded-full border-[4px] border-accent/20 bg-accent/10">
          <span className="text-[18px] font-bold text-accent">{data.matchScore}%</span>
        </div>
      </div>

      {/* Resume Bullets */}
      <div className="rounded-2xl border border-line bg-bg p-5">
        <h3 className="mb-4 text-[13px] font-semibold text-fg">Optimised Resume Bullets</h3>
        <div className="space-y-4">
          {data.resumeBullets?.map((b, i) => (
            <div key={i} className="rounded-xl bg-surface/40 p-3">
              <p className="text-[11px] line-through text-muted/60 mb-2">{b.original}</p>
              <p className="text-[12px] text-fg font-medium mb-2">{b.rewritten}</p>
              <span className="inline-block rounded-md bg-accent/10 px-2 py-1 text-[10px] text-accent">Why it&apos;s better: {b.whyBetter}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Interview Landmines */}
      <div className="rounded-2xl border border-line bg-bg p-5">
        <h3 className="mb-4 text-[13px] font-semibold text-danger">⚠ Interview Landmines</h3>
        <div className="space-y-3">
          {data.interviewLandmines?.map((l, i) => (
            <div key={i} className="rounded-xl border border-danger/20 bg-danger/5 p-3">
              <p className="text-[12px] font-medium text-danger mb-1">{l.question}</p>
              <p className="text-[11px] text-fg">{l.howToAnswer}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Reddit Intel Panel ──────────────────────────────────────────────────────
function RedditIntelPanel({ data }) {
  if (!data) return null;
  return (
    <div className="space-y-4">
      {/* Sentiment & Verdict */}
      <div className="rounded-2xl border border-line bg-bg p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13px] font-semibold text-fg">Sentiment Score</h3>
          <span className={`text-[15px] font-bold ${data.sentimentScore > 50 ? 'text-accent' : 'text-danger'}`}>{data.sentimentScore}%</span>
        </div>
        <div className="rounded-lg bg-surface/60 p-3 text-[12px] text-muted">
          <strong className="text-fg">Verdict: </strong>{data.verdict}
        </div>
      </div>

      {/* Loves vs Hates */}
      <div className="grid grid-cols-1 gap-4">
        <div className="rounded-2xl border border-line bg-bg p-5">
          <h3 className="mb-3 text-[13px] font-semibold text-accent">What they Love</h3>
          <ul className="space-y-3">
            {data.loves?.map((l, i) => (
              <li key={i} className="text-[12px]">
                <span className="font-medium text-fg block mb-1">{l.point}</span>
                <span className="text-muted/80 text-[11px] italic">&quot;{l.exampleQuote}&quot;</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-line bg-bg p-5">
          <h3 className="mb-3 text-[13px] font-semibold text-danger">What they Hate</h3>
          <ul className="space-y-3">
            {data.hates?.map((h, i) => (
              <li key={i} className="text-[12px]">
                <span className="font-medium text-fg block mb-1">{h.point}</span>
                <span className="text-muted/80 text-[11px] italic">&quot;{h.exampleQuote}&quot;</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Hidden Gem */}
      <div className="rounded-2xl border border-accent/30 bg-accent/5 p-5">
        <h3 className="mb-2 text-[13px] font-semibold text-accent">💎 Hidden Gem Insight</h3>
        <p className="text-[12px] leading-relaxed text-fg">{data.hiddenGem}</p>
      </div>
    </div>
  );
}

// ─── Meeting Prep Panel ──────────────────────────────────────────────────────
function MeetingPrepPanel({ data }) {
  if (!data) return null;
  return (
    <div className="space-y-4">
      {/* Snapshot */}
      <div className="rounded-2xl border border-line bg-bg p-5">
        <h3 className="mb-2 text-[13px] font-semibold text-fg">Company Snapshot</h3>
        <p className="text-[12px] leading-relaxed text-muted">{data.companySnapshot}</p>
      </div>

      {/* Smart Questions */}
      <div className="rounded-2xl border border-line bg-bg p-5">
        <h3 className="mb-3 text-[13px] font-semibold text-fg">Smart Questions to Ask</h3>
        <div className="space-y-3">
          {data.smartQuestions?.map((q, i) => (
            <div key={i} className="group relative rounded-xl border border-line bg-surface/40 p-3 hover:border-accent/50 cursor-pointer" onClick={() => navigator.clipboard.writeText(q.question)}>
              <p className="text-[12px] font-medium text-fg mb-1">{q.question}</p>
              <p className="text-[10px] text-accent">Strategic Value: {q.strategicValue}</p>
              <span className="absolute top-3 right-3 text-[10px] text-muted opacity-0 transition-opacity group-hover:opacity-100">Copy</span>
            </div>
          ))}
        </div>
      </div>

      {/* Strongest Angle */}
      <div className="rounded-2xl border border-accent/30 bg-accent/5 p-5">
        <h3 className="mb-2 text-[13px] font-semibold text-accent">Your Strongest Angle</h3>
        <p className="text-[12px] leading-relaxed text-fg">{data.yourStrongestAngle}</p>
        <div className="mt-3 rounded-lg bg-bg/50 p-2 text-[11px] text-muted">
          <strong className="text-fg">Impress them with: </strong>{data.impressThemWith}
        </div>
      </div>
      
      {/* Landmines */}
      <div className="rounded-2xl border border-line bg-bg p-5">
        <h3 className="mb-3 text-[13px] font-semibold text-danger">⚠ Topics to Avoid</h3>
        <ul className="space-y-2">
          {data.landmines?.map((l, i) => (
            <li key={i} className="text-[12px]">
              <span className="font-medium text-fg">{l.topic}: </span>
              <span className="text-muted">{l.why}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ─── Competitor Intel Panel ──────────────────────────────────────────────────
function CompetitorIntelPanel({ data }) {
  if (!data) return null;
  return (
    <div className="space-y-4">
      {/* Competitors Matrix */}
      <div className="rounded-2xl border border-line bg-bg p-5 overflow-x-auto">
        <h3 className="mb-4 text-[13px] font-semibold text-fg">Competitor Matrix</h3>
        <div className="space-y-3">
          {data.competitors?.map((c, i) => (
            <div key={i} className="rounded-xl border border-line bg-surface/40 p-3">
              <div className="flex justify-between items-start mb-2">
                <span className="text-[13px] font-bold text-fg">{c.name}</span>
                <span className="text-[11px] rounded-md bg-line px-2 py-0.5 text-muted">{c.pricing}</span>
              </div>
              <p className="text-[11px] text-muted mb-2"><strong className="text-fg">Best for:</strong> {c.bestFor}</p>
              <div className="rounded-md bg-danger/10 p-2 border border-danger/20">
                <span className="text-[10px] text-danger font-semibold uppercase tracking-wider block mb-1">Fatal Weakness</span>
                <p className="text-[11px] text-fg">{c.fatalWeakness}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* The Gap & Threat */}
      <div className="rounded-2xl border border-line bg-bg p-5">
        <h3 className="mb-2 text-[13px] font-semibold text-accent">The Market Gap</h3>
        <p className="text-[12px] leading-relaxed text-muted mb-4">{data.theGap}</p>
        
        <h3 className="mb-2 text-[13px] font-semibold text-danger">Biggest Threat: {data.biggestThreat?.name}</h3>
        <p className="text-[12px] text-fg mb-2">{data.biggestThreat?.why}</p>
        <div className="rounded-lg bg-surface/60 p-2 text-[11px] text-muted">
          <strong className="text-fg">Defense Strategy: </strong>{data.biggestThreat?.howToDefend}
        </div>
      </div>

      {/* Things to Steal */}
      <div className="rounded-2xl border border-accent/30 bg-accent/5 p-5">
        <h3 className="mb-3 text-[13px] font-semibold text-accent">What to Steal</h3>
        <ul className="space-y-3">
          {data.thingsToSteal?.map((t, i) => (
            <li key={i} className="text-[12px] rounded-xl bg-bg/50 p-3">
              <span className="font-medium text-fg block mb-1">Steal from {t.from}: {t.what}</span>
              <span className="text-[11px] text-muted">Why: {t.why}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ─── Newsletter Panel ────────────────────────────────────────────────────────
function NewsletterPanel({ data }) {
  if (!data) return null;
  return (
    <div className="space-y-4">
      {/* Status */}
      <div className="rounded-2xl border border-success/30 bg-success/5 p-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-success/20">
          <span className="text-[20px]">✉</span>
        </div>
        <h3 className="mb-1 text-[15px] font-semibold text-success">Newsletter Dispatched</h3>
        <p className="text-[12px] text-success/80">
          Successfully curated {data.articlesCount} articles and sent to your inbox.
        </p>
      </div>

      {/* Details */}
      <div className="rounded-2xl border border-line bg-bg p-5">
        <h3 className="mb-4 text-[13px] font-semibold text-fg">Email Preview</h3>
        <div className="space-y-3">
          <div>
            <span className="text-[10px] font-mono text-dim uppercase tracking-wider block mb-1">Subject Line</span>
            <p className="text-[13px] font-medium text-fg">{data.subject}</p>
          </div>
          <div>
            <span className="text-[10px] font-mono text-dim uppercase tracking-wider block mb-1">Preview Text</span>
            <p className="text-[12px] text-muted">{data.previewText}</p>
          </div>
        </div>
        <div className="mt-5 rounded-xl bg-surface/60 p-4 text-center">
          <p className="text-[12px] text-muted">Check your email client for the full HTML newsletter layout.</p>
        </div>
      </div>
    </div>
  );
}
