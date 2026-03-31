import YahooFinance from "yahoo-finance2"

const yahooFinance = new YahooFinance({ suppressNotices: ["yahooSurvey"] })

export interface MacroData {
  bondYield10Y: string
  fedFundsRate: string
  fetchedAt: string
}

export interface CompanyData {
  name: string
  ticker: string
  currentPrice: string
  marketCap: string
  trailingPE: string
  forwardPE: string
  roe: string
  freeCashFlow: string
  revenueGrowth: string
  grossMargin: string
  operatingMargin: string
  debtToEquity: string
  fiftyTwoWeekHigh: string
  fiftyTwoWeekLow: string
  dividendYield: string
  beta: string
  fetchedAt: string
}

function fmt(val: number | undefined | null, suffix = ""): string {
  if (val == null || isNaN(val)) return "N/A"
  return `${val}${suffix}`
}

function fmtBillions(val: number | undefined | null): string {
  if (val == null || isNaN(val)) return "N/A"
  return `${(val / 1e9).toFixed(2)}B USD`
}

function fmtPercent(val: number | undefined | null): string {
  if (val == null || isNaN(val)) return "N/A"
  return `${(val * 100).toFixed(2)}%`
}

function fmtPrice(val: number | undefined | null): string {
  if (val == null || isNaN(val)) return "N/A"
  return `$${val.toFixed(2)}`
}

export async function fetchMacroData(): Promise<MacroData> {
  const now = new Date().toISOString().slice(0, 10)
  console.log(`[market-data] fetchMacroData called`)
  try {
    const tnx = await yahooFinance.quote("^TNX")
    const fedRate = await yahooFinance.quote("^IRX").catch(() => null)
    console.log(`[market-data] macro OK — 10Y: ${tnx?.regularMarketPrice}, IRX: ${fedRate?.regularMarketPrice}`)

    return {
      bondYield10Y: tnx?.regularMarketPrice != null
        ? `${tnx.regularMarketPrice.toFixed(2)}%`
        : "N/A",
      fedFundsRate: fedRate?.regularMarketPrice != null
        ? `${fedRate.regularMarketPrice.toFixed(2)}%`
        : "N/A",
      fetchedAt: now,
    }
  } catch (err) {
    console.error(`[market-data] fetchMacroData FAILED:`, err instanceof Error ? err.message : err)
    return { bondYield10Y: "N/A", fedFundsRate: "N/A", fetchedAt: now }
  }
}

export async function fetchCompanyData(ticker: string): Promise<CompanyData> {
  const now = new Date().toISOString().slice(0, 10)
  console.log(`\n[market-data] fetchCompanyData called with ticker="${ticker}"`)

  let quote: Record<string, unknown> | null = null
  let fin: Record<string, unknown> | null = null
  let stats: Record<string, unknown> | null = null
  let detail: Record<string, unknown> | null = null

  try {
    quote = await yahooFinance.quote(ticker) as Record<string, unknown> | null
    console.log(`[market-data] quote OK — ${(quote as Record<string, unknown>)?.shortName ?? ticker}`)
  } catch (err) {
    console.error(`[market-data] quote() FAILED for "${ticker}":`, err instanceof Error ? err.message : err)
  }

  try {
    const summary = await yahooFinance.quoteSummary(ticker, {
      modules: ["financialData", "defaultKeyStatistics", "summaryDetail", "price"],
    })
    fin = (summary?.financialData ?? null) as Record<string, unknown> | null
    stats = (summary?.defaultKeyStatistics ?? null) as Record<string, unknown> | null
    detail = (summary?.summaryDetail ?? null) as Record<string, unknown> | null
    console.log(`[market-data] quoteSummary OK — ROE: ${fin?.returnOnEquity}, FCF: ${fin?.freeCashflow}, PE: ${detail?.trailingPE}`)
  } catch (err) {
    console.error(`[market-data] quoteSummary() FAILED for "${ticker}":`, err instanceof Error ? err.message : err)
  }

  const q = quote as Record<string, unknown> | null

  return {
    name: (q?.shortName as string) ?? (q?.longName as string) ?? ticker,
    ticker,
    currentPrice: fmtPrice(q?.regularMarketPrice as number | undefined),
    marketCap: fmtBillions(q?.marketCap as number | undefined),
    trailingPE: fmt(detail?.trailingPE as number | undefined),
    forwardPE: fmt(detail?.forwardPE as number | undefined),
    roe: fmtPercent(fin?.returnOnEquity as number | undefined),
    freeCashFlow: fmtBillions(fin?.freeCashflow as number | undefined),
    revenueGrowth: fmtPercent(fin?.revenueGrowth as number | undefined),
    grossMargin: fmtPercent(fin?.grossMargins as number | undefined),
    operatingMargin: fmtPercent(fin?.operatingMargins as number | undefined),
    debtToEquity: fmt(fin?.debtToEquity as number | undefined),
    fiftyTwoWeekHigh: fmtPrice(detail?.fiftyTwoWeekHigh as number | undefined),
    fiftyTwoWeekLow: fmtPrice(detail?.fiftyTwoWeekLow as number | undefined),
    dividendYield: fmtPercent(detail?.dividendYield as number | undefined),
    beta: fmt(stats?.beta as number | undefined),
    fetchedAt: now,
  }
}

export function formatMarketDataBlock(macro: MacroData, company: CompanyData): string {
  return `
--- 실시간 시장 데이터 (${company.fetchedAt} 자동 수집) ---

[거시경제 — Macro]
• 미국 10년물 국채 수익률: ${macro.bondYield10Y}
• 미국 단기금리 (13주 T-Bill): ${macro.fedFundsRate}

[기업 기본 정보]
• 기업명: ${company.name}
• 티커: ${company.ticker}
• 현재 주가: ${company.currentPrice}
• 시가총액: ${company.marketCap}
• 52주 최고/최저: ${company.fiftyTwoWeekHigh} / ${company.fiftyTwoWeekLow}
• 베타: ${company.beta}

[정량 지표 — Quantitative]
• Trailing P/E: ${company.trailingPE}
• Forward P/E: ${company.forwardPE}
• ROE (Return on Equity): ${company.roe}
• 잉여현금흐름 (FCF): ${company.freeCashFlow}
• 매출 성장률: ${company.revenueGrowth}
• 매출총이익률: ${company.grossMargin}
• 영업이익률: ${company.operatingMargin}
• 부채비율 (D/E): ${company.debtToEquity}
• 배당수익률: ${company.dividendYield}
`.trim()
}
