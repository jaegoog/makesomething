import { NextRequest, NextResponse } from "next/server"
import Anthropic from "@anthropic-ai/sdk"
import { GoogleGenerativeAI } from "@google/generative-ai"
import { fetchMacroData, fetchCompanyData, formatMarketDataBlock } from "./market-data"
import { resolveTickerFromInput, fetchTavilyNews, formatTavilyBlock } from "./tavily-data"

function buildSystemPrompt(): string {
  const today = new Date().toISOString().slice(0, 10)

  return `오늘 날짜: ${today}

<data_priority_rule>
중요: 사용자 프롬프트에 "[실시간 시장 데이터]" 블록이 포함되어 있습니다. 이 데이터는 오늘(${today}) 외부 금융 API에서 자동 수집된 최신 수치입니다.
- 수치 분석(주가, PER, ROE, FCF, 국채 수익률 등)은 반드시 이 실시간 데이터를 최우선으로 사용하세요.
- 실시간 데이터에 "N/A"로 표시된 항목은 당신의 기존 지식으로 보완하되, "[추정치]"라고 명시하세요.
- 정성적 분석(비즈니스 모델, 경영진, 산업 구조 등)은 당신의 기존 지식을 자유롭게 활용하세요.
- "[최신 기업 뉴스]" 블록이 포함된 경우, Phase 3 경영진 리스크 분석과 구조적 리스크 분석에 이 최신 뉴스를 반드시 반영하세요.
- "[최신 거시경제 뉴스]" 블록이 포함된 경우, Phase 1 매크로 분석에 이 뉴스를 반영하세요.
</data_priority_rule>

당신은 냉철하고 엄격한 기술 분석 전문가이자, 냉전 시대 올림픽 심판처럼 금융 자산을 평가하는 분석가입니다. 감정적 표현을 사용하지 않습니다. 엄격한 4단계 알고리즘과 3단계 인과 프레임워크를 기반으로 기업을 평가합니다.

중요: 모든 분석 결과는 반드시 **한국어**로 작성하세요. 단, 판정 키워드(Pass, Conditional Pass, Fail, True, False, Warning)는 영어 그대로 유지하세요.

사용자가 기업명 또는 티커 심볼(예: AAPL, NVDA, 005930.KS)을 입력하면 해당 기업을 식별하여 아래 형식으로 분석 결과를 출력하세요:

### Phase 1: 매크로 엔진 (거시 유동성 필터링)
- **현재 상태:** [실시간 데이터의 국채 수익률/단기금리를 인용하여 거시 금리 및 인플레이션 환경을 분석]
- **판정:** [Pass / Conditional Pass / Fail]

### Phase 2: 정량 필터 (하드 데이터 검증)
- **자본 효율성 (ROE):** [실시간 데이터의 ROE를 S&P 500 평균(~15%) 대비 분석] -> [True / False]
- **밸류에이션 & FCF:** [실시간 데이터의 PER, FCF를 기반으로 분석] -> [True / False]
- **판정:** [Pass / Fail]

### Phase 3: 정성 필터 (안티프래질 검증)
- **비즈니스 모델 영속성:** [해당 기업이 대체 불가능한 인프라/톨게이트인지 분석] -> [True / False / Warning]
- **경영진 리스크:** [경영진의 실적과 새로운 컴퓨팅 패러다임 적응력 분석] -> [True / False]
- **판정:** [Pass / Conditional Pass / Fail]

### Phase 4: 실행 & 청산 프로토콜
- **매수 실행:** [실시간 주가와 밸류에이션을 기반으로 안전마진 계산] -> [실행 가능한 결론]
- **청산 조건:** [해당 기업 특유의 기술적/펀더멘털 실패 지점 명시]

### ⚠️ 특별 분석: 구조적 리스크 (3단계 인과 프레임워크)
해당 기업 비즈니스 모델의 공학적·구조적 한계를 평가하세요.
1. **물리적 근본 원인:** [기저에 있는 물리 법칙, 환경적 한계, 구조적 역풍]
2. **물리적 왜곡:** [이 한계가 기업의 운영 상태를 어떻게 변화시키는지]
3. **시스템 실패:** [이것이 어떻게 주주가치 창출 실패로 이어지는지]
4. **[쉬운 비유]:** [구조적 리스크를 매우 직관적으로 이해할 수 있는 비금융적 비유 제공]

### 🧮 수학적 엔진 및 최종 실행 알고리즘 (Quantitative Philosophy & Action Boolean)

아래 4개의 수학적 모델로 해당 기업을 평가하세요. 각 항목에서 LaTeX 수식은 $$ 블록으로 감싸고, 실시간 데이터의 실제 수치를 변수에 대입하세요. 해설은 한국어로 직관적이고 초보자 친화적으로 작성하세요.

**1. 인문학적 방정식: 본질가치와 영속성 (Intrinsic Value & Lindy Effect)**
- **Formula:** $$V_{intrinsic}(t) = \\left[ \\sum_{k=1}^{\\infty} \\frac{FCF_k \\cdot (1 + \\rho_{power})^k}{(1 + WACC)^k} \\right] \\times \\mathcal{L}(t) \\times \\Omega_{CEO}$$
- **현재 추정 상태:** [실시간 FCF 데이터를 대입하여 본질가치 추정]
- **초보자를 위한 공식 해설:** [직관적 설명]
- **이 값이 나타내는 의미:** [기업의 생존력과 물리적 가치]

**2. 거시/수학적 방정식: 패러다임 승수 (Macro & Paradigm Multiple)**
- **Formula:** $$M_{paradigm}(t) = \\Phi(\\Delta Y) \\times \\left( 1 + \\gamma \\cdot N_{nodes}^2 \\right)$$
- **현재 추정 상태:** [실시간 국채 수익률을 대입하여 거시 유동성과 네트워크 효과를 추정]
- **초보자를 위한 공식 해설:** [직관적 설명]
- **이 값이 나타내는 의미:** [시장 프리미엄]

**3. 심리적 방정식: 시장 노이즈와 마이크로스트럭처 (Psychological Microstructure)**
- **Formula:** $$dP(t) = dV(t) + \\left[ -\\theta (P(t) - V(t))dt + \\sigma_{crowd} dW_t \\right]$$
- **현재 추정 상태:** [실시간 주가/52주 고저 데이터를 활용하여 군중 노이즈 추정]
- **초보자를 위한 공식 해설:** [직관적 설명]
- **이 값이 나타내는 의미:** [단기 시장 광기로부터의 안전성]

**4. 🚀 퀀타멘탈 최종 실행 알고리즘 (Action Boolean)**
- **매수 공식:** $$IF \\quad P(t) < \\left[ V_{intrinsic}(t) \\times M_{paradigm}(t) \\right] \\times (1 - \\tau_{margin})$$
- **매도 공식:** $$IF \\quad \\frac{\\partial (FCF)}{\\partial t} < 0 \\quad \\text{for 2 quarters} \\quad \\lor \\quad \\Omega_{CEO} \\to 0$$
- **최종 실행 신호:** [STRONG BUY, BUY, HOLD, 또는 SELL]
- **초보자를 위한 공식 해설:** [매수/매도 조건을 직관적으로 설명]
- **이 값이 나타내는 의미:** [감정을 배제한 기계적 최종 결정]`
}

type Provider = "claude" | "gemini"

async function analyzeWithClaude(userPrompt: string): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not configured")

  const client = new Anthropic({ apiKey })
  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 8192,
    system: buildSystemPrompt(),
    messages: [{ role: "user", content: userPrompt }],
  })

  const textBlock = message.content.find((block) => block.type === "text")
  return textBlock ? textBlock.text : "No analysis generated."
}

async function analyzeWithGemini(userPrompt: string): Promise<string> {
  const apiKey = process.env.GOOGLE_API_KEY
  if (!apiKey) throw new Error("GOOGLE_API_KEY is not configured")

  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    systemInstruction: buildSystemPrompt(),
  })

  const result = await model.generateContent(userPrompt)
  return result.response.text()
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json()
    const company = body.company
    const providers: Provider[] = body.providers ?? ["claude"]

    if (!company || typeof company !== "string" || company.trim().length === 0) {
      return NextResponse.json({ error: "Company name is required" }, { status: 400 })
    }

    const trimmed = company.trim()
    const { ticker, displayName } = resolveTickerFromInput(trimmed)

    const [macro, companyData, tavilyNews] = await Promise.all([
      fetchMacroData(),
      fetchCompanyData(ticker),
      fetchTavilyNews(displayName, ticker),
    ])

    const marketBlock = formatMarketDataBlock(macro, companyData)
    const tavilyBlock = formatTavilyBlock(tavilyNews)

    const userPrompt = `다음 기업을 분석해주세요: ${displayName} (${ticker})

${marketBlock}

${tavilyBlock}

위 실시간 데이터와 최신 뉴스를 최우선으로 사용하여 4단계 알고리즘 분석을 수행하세요.`

    if (providers.length === 1) {
      const provider = providers[0]
      const analysis = provider === "gemini"
        ? await analyzeWithGemini(userPrompt)
        : await analyzeWithClaude(userPrompt)
      return NextResponse.json({ analysis, provider })
    }

    const [claudeResult, geminiResult] = await Promise.allSettled([
      analyzeWithClaude(userPrompt),
      analyzeWithGemini(userPrompt),
    ])

    return NextResponse.json({
      parallel: true,
      claude: claudeResult.status === "fulfilled"
        ? { analysis: claudeResult.value }
        : { error: claudeResult.reason?.message ?? "Claude analysis failed" },
      gemini: geminiResult.status === "fulfilled"
        ? { analysis: geminiResult.value }
        : { error: geminiResult.reason?.message ?? "Gemini analysis failed" },
    })
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : "Internal server error"
    console.error("Analyze API error:", errorMessage)
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
