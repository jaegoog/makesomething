"use client"

import { useState, useCallback, isValidElement, type FormEvent, type ReactNode } from "react"
import ReactMarkdown from "react-markdown"
import remarkMath from "remark-math"
import rehypeKatex from "rehype-katex"
import "katex/dist/katex.min.css"

function extractPlainText(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return ""
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(extractPlainText).join("")
  if (isValidElement(node)) {
    const props = node.props as Record<string, unknown>
    if (props && "children" in props) return extractPlainText(props.children as ReactNode)
  }
  return ""
}

type Provider = "claude" | "gemini"

interface ParallelResult {
  parallel: true
  claude: { analysis?: string; error?: string }
  gemini: { analysis?: string; error?: string }
}

function MarkdownPanel({ content, title, accent }: { content: string; title: string; accent: string }) {
  return (
    <section className="p-5 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex flex-col h-full">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-[var(--border)]">
        <span className={`w-2.5 h-2.5 rounded-full ${accent}`} />
        <h2 className="text-sm font-semibold tracking-wide uppercase text-[var(--muted)]">{title}</h2>
      </div>
      <div className="result-markdown text-sm leading-relaxed flex-1">
        <ReactMarkdown
          remarkPlugins={[remarkMath]}
          rehypePlugins={[rehypeKatex]}
          components={{
            h3: ({ children }) => (
              <h3 className="text-lg font-bold mt-6 mb-3 pb-2 border-b border-[var(--border)] text-[var(--text)]">
                {children}
              </h3>
            ),
            strong: ({ children }) => {
              const text = extractPlainText(children)
              if (/strong buy/i.test(text)) return <strong className="text-emerald-400 text-base">{children}</strong>
              if (/\bbuy\b/i.test(text) && !/strong/i.test(text)) return <strong className="text-green-400">{children}</strong>
              if (/\bsell\b/i.test(text)) return <strong className="text-red-400 text-base">{children}</strong>
              if (/\bhold\b/i.test(text)) return <strong className="text-amber-400">{children}</strong>
              if (/pass/i.test(text) && !/conditional/i.test(text)) return <strong className="text-green-400">{children}</strong>
              if (/conditional/i.test(text)) return <strong className="text-amber-400">{children}</strong>
              if (/fail|false/i.test(text)) return <strong className="text-red-400">{children}</strong>
              if (/warning/i.test(text)) return <strong className="text-amber-400">{children}</strong>
              if (/true/i.test(text)) return <strong className="text-green-400">{children}</strong>
              if (/추정치/i.test(text)) return <strong className="text-orange-400">{children}</strong>
              return <strong className="text-[#c4c4d4]">{children}</strong>
            },
            li: ({ children }) => {
              const text = extractPlainText(children)
              let dotColor = "bg-[var(--muted)]"
              if (/pass|true/i.test(text) && !/conditional|fail|false|warning/i.test(text)) dotColor = "bg-green-400"
              if (/fail|false/i.test(text)) dotColor = "bg-red-400"
              if (/conditional|warning/i.test(text)) dotColor = "bg-amber-400"
              return (
                <li className="flex items-start gap-2 mb-1">
                  <span className={`mt-2 w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} />
                  <span className="min-w-0 flex-1">{children}</span>
                </li>
              )
            },
            ul: ({ children }) => <ul className="space-y-1 my-2">{children}</ul>,
            ol: ({ children }) => <ol className="space-y-1 my-2 list-decimal list-inside">{children}</ol>,
            p: ({ children }) => (
              <p className="my-2 text-[var(--text)]">{children}</p>
            ),
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    </section>
  )
}

export default function Home() {
  const [company, setCompany] = useState("")
  const [selected, setSelected] = useState<Set<Provider>>(new Set(["claude"]))
  const [singleResult, setSingleResult] = useState("")
  const [singleProvider, setSingleProvider] = useState("")
  const [parallelResult, setParallelResult] = useState<ParallelResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const toggleProvider = useCallback((p: Provider) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(p)) {
        if (next.size > 1) next.delete(p)
      } else {
        next.add(p)
      }
      return next
    })
  }, [])

  const handleSubmit = useCallback(async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = company.trim()
    if (!trimmed) return

    setLoading(true)
    setError("")
    setSingleResult("")
    setSingleProvider("")
    setParallelResult(null)

    try {
      const providers = Array.from(selected)
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company: trimmed, providers }),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || `Server responded with ${res.status}`)
      }

      const data = await res.json()

      if (data.parallel) {
        setParallelResult(data as ParallelResult)
      } else {
        setSingleResult(data.analysis)
        setSingleProvider(data.provider)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred")
    } finally {
      setLoading(false)
    }
  }, [company, selected])

  const isBoth = selected.size === 2

  return (
    <main className={`mx-auto px-4 py-12 ${isBoth || parallelResult ? "w-full max-w-[100vw] px-6" : "max-w-3xl"}`}>
      {/* Header */}
      <header className="text-center mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border)] bg-[var(--surface)] text-xs tracking-widest uppercase text-[var(--muted)] mb-4">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          Cold-Blooded Mode
        </div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          Financial Algorithm Analyzer
        </h1>
        <p className="text-[var(--muted)] text-sm">
          4-Phase Algorithm &middot; 3-Step Causal Risk Framework &middot; Real-Time Data
        </p>
      </header>

      {/* Provider Selection */}
      <div className="flex justify-center gap-3 mb-6">
        <button
          type="button"
          onClick={() => toggleProvider("claude")}
          className={`px-4 py-2 rounded-lg text-sm font-medium border transition cursor-pointer ${
            selected.has("claude")
              ? "bg-orange-600/20 border-orange-500/50 text-orange-300"
              : "bg-[var(--surface)] border-[var(--border)] text-[var(--muted)] hover:border-orange-500/30"
          }`}
          aria-label="Toggle Claude provider"
          tabIndex={0}
        >
          <span className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${selected.has("claude") ? "bg-orange-400" : "bg-[var(--muted)]"}`} />
            Claude
          </span>
        </button>
        <button
          type="button"
          onClick={() => toggleProvider("gemini")}
          className={`px-4 py-2 rounded-lg text-sm font-medium border transition cursor-pointer ${
            selected.has("gemini")
              ? "bg-blue-600/20 border-blue-500/50 text-blue-300"
              : "bg-[var(--surface)] border-[var(--border)] text-[var(--muted)] hover:border-blue-500/30"
          }`}
          aria-label="Toggle Gemini provider"
          tabIndex={0}
        >
          <span className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${selected.has("gemini") ? "bg-blue-400" : "bg-[var(--muted)]"}`} />
            Gemini
          </span>
        </button>
        {isBoth && (
          <span className="flex items-center px-3 py-2 rounded-lg text-xs font-medium bg-purple-600/15 border border-purple-500/30 text-purple-300">
            Parallel Compare
          </span>
        )}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="mb-8">
        <div className="flex gap-3">
          <input
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="기업명 또는 티커 입력 (예: 삼성전자, AAPL, NVDA, Tesla)"
            disabled={loading}
            className="flex-1 px-4 py-3 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] transition disabled:opacity-50"
            aria-label="Company name input"
            tabIndex={0}
          />
          <button
            type="submit"
            disabled={loading || !company.trim()}
            className={`px-6 py-3 rounded-lg font-semibold text-sm tracking-wide transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
              loading
                ? "bg-[var(--accent)] text-white analyzing-glow"
                : "bg-[var(--accent)] hover:bg-indigo-500 text-white"
            }`}
            tabIndex={0}
            aria-label="Run algorithm analysis"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                {isBoth ? "병렬 분석 중..." : "분석 중..."}
              </span>
            ) : (
              "알고리즘 실행"
            )}
          </button>
        </div>
        <p className="mt-2 text-xs text-[var(--muted)]">
          실시간 시장 데이터(주가, PER, ROE, FCF, 국채 수익률 등)가 서버에서 자동으로 수집되어 분석에 반영됩니다.
        </p>
      </form>

      {/* Error */}
      {error && (
        <div className="mb-6 p-4 rounded-lg bg-red-950/40 border border-red-900/50 text-red-300 text-sm" role="alert">
          <strong className="text-red-400">Error:&nbsp;</strong>{error}
        </div>
      )}

      {/* Single Result */}
      {singleResult && (
        <MarkdownPanel
          content={singleResult}
          title={singleProvider === "gemini" ? "Gemini Analysis" : "Claude Analysis"}
          accent={singleProvider === "gemini" ? "bg-blue-400" : "bg-orange-400"}
        />
      )}

      {/* Parallel Result — exact 50/50 split */}
      {parallelResult && (
        <div className="flex gap-4 w-full" style={{ minHeight: "60vh" }}>
          <div className="w-1/2 min-w-0">
            {parallelResult.claude.analysis ? (
              <MarkdownPanel content={parallelResult.claude.analysis} title="Claude Analysis" accent="bg-orange-400" />
            ) : (
              <div className="p-5 rounded-xl bg-[var(--surface)] border border-red-900/50 h-full">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-400" />
                  <h2 className="text-sm font-semibold tracking-wide uppercase text-[var(--muted)]">Claude</h2>
                </div>
                <p className="text-red-400 text-sm">{parallelResult.claude.error}</p>
              </div>
            )}
          </div>
          <div className="w-1/2 min-w-0">
            {parallelResult.gemini.analysis ? (
              <MarkdownPanel content={parallelResult.gemini.analysis} title="Gemini Analysis" accent="bg-blue-400" />
            ) : (
              <div className="p-5 rounded-xl bg-[var(--surface)] border border-red-900/50 h-full">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-400" />
                  <h2 className="text-sm font-semibold tracking-wide uppercase text-[var(--muted)]">Gemini</h2>
                </div>
                <p className="text-red-400 text-sm">{parallelResult.gemini.error}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="text-center mt-12 text-xs text-[var(--muted)]">
        Powered by Anthropic Claude &amp; Google Gemini &middot; Yahoo Finance Real-Time Data &middot; 투자 조언이 아닙니다
      </footer>
    </main>
  )
}
