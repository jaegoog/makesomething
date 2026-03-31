import { tavily } from "@tavily/core"

const TICKER_MAP: Record<string, string> = {
  "삼성전자": "005930.KS",
  "sk하이닉스": "000660.KS",
  "네이버": "035420.KS",
  "카카오": "035720.KS",
  "현대차": "005380.KS",
  "현대자동차": "005380.KS",
  "기아": "000270.KS",
  "lg에너지솔루션": "373220.KS",
  "셀트리온": "068270.KS",
  "포스코홀딩스": "005490.KS",
  "kb금융": "105560.KS",
  "신한지주": "055550.KS",
  "하나금융지주": "086790.KS",
  "lg전자": "066570.KS",
  "lg화학": "051910.KS",
  "삼성sdi": "006400.KS",
  "삼성바이오로직스": "207940.KS",
  "크래프톤": "259960.KS",
  "두산에너빌리티": "034020.KS",
  "한화에어로스페이스": "012450.KS",
}

export function resolveTickerFromInput(input: string): { ticker: string; displayName: string } {
  const lower = input.toLowerCase().trim()

  const mapped = TICKER_MAP[lower]
  if (mapped) return { ticker: mapped, displayName: input }

  const looksLikeTicker = /^[A-Z0-9.^-]{1,12}$/i.test(input.trim())
  if (looksLikeTicker) return { ticker: input.trim().toUpperCase(), displayName: input.trim().toUpperCase() }

  return { ticker: input.trim(), displayName: input.trim() }
}

export interface TavilyNewsData {
  recentNews: string[]
  macroContext: string[]
  fetchedAt: string
}

export async function fetchTavilyNews(companyName: string, ticker: string): Promise<TavilyNewsData> {
  const now = new Date().toISOString().slice(0, 10)
  const apiKey = process.env.TAVILY_API_KEY

  if (!apiKey) {
    return { recentNews: [], macroContext: [], fetchedAt: now }
  }

  const tvly = tavily({ apiKey })

  try {
    const [companyResult, macroResult] = await Promise.allSettled([
      tvly.search(`${companyName} ${ticker} stock latest news earnings CEO`, {
        topic: "finance" as "general",
        searchDepth: "advanced",
        maxResults: 5,
      }),
      tvly.search("US Federal Reserve interest rate inflation macro economy latest", {
        topic: "finance" as "general",
        searchDepth: "basic",
        maxResults: 3,
      }),
    ])

    const recentNews = companyResult.status === "fulfilled"
      ? companyResult.value.results.map((r) => `[${r.title}] ${r.content?.slice(0, 300) ?? ""}`)
      : []

    const macroContext = macroResult.status === "fulfilled"
      ? macroResult.value.results.map((r) => `[${r.title}] ${r.content?.slice(0, 300) ?? ""}`)
      : []

    return { recentNews, macroContext, fetchedAt: now }
  } catch (err) {
    console.error("Tavily fetch error:", err)
    return { recentNews: [], macroContext: [], fetchedAt: now }
  }
}

export function formatTavilyBlock(data: TavilyNewsData): string {
  const sections: string[] = []

  if (data.macroContext.length > 0) {
    sections.push("[최신 거시경제 뉴스 — Tavily 실시간 검색]")
    data.macroContext.forEach((item, i) => {
      sections.push(`${i + 1}. ${item}`)
    })
  }

  if (data.recentNews.length > 0) {
    sections.push("")
    sections.push("[최신 기업 뉴스 — Tavily 실시간 검색]")
    data.recentNews.forEach((item, i) => {
      sections.push(`${i + 1}. ${item}`)
    })
  }

  if (sections.length === 0) return ""

  return sections.join("\n")
}
