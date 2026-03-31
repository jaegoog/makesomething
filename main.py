"""
main.py — 퀀트 백테스트 시스템 진입점

사용법:
  python main.py                                       (기본: AAPL + RSI 전략)
  python main.py --ticker MSFT --rule rules/mfi_strategy.yaml
  python main.py --ticker TSLA --start 2021-01-01 --end 2025-12-31 --cash 50000

YAML 규칙 파일을 바꾸면 전략이 즉시 교체됩니다.
"""

import argparse

from engine.data_fetcher import fetch_ohlcv
from engine.investor_flow import fetch_investor_flow
from engine.financials_fetcher import fetch_financials
from engine.backtest_engine import run_backtest
from report.reporter import print_report


def run(
    ticker: str,
    rule_path: str,
    start: str,
    end: str,
    initial_cash: float,
) -> dict:
    """
    백테스트 전체 파이프라인을 실행한다.

    비유: 버튼 하나로 모든 과정이 자동 진행되는 '원클릭 시뮬레이터'.
         1) 차트 데이터 수집 → 2) 규칙 적용 → 3) 시뮬레이션 → 4) 리포트 출력

    Parameters
    ----------
    ticker       : 종목 티커 (예: "AAPL")
    rule_path    : YAML 규칙 파일 경로 (예: "rules/rsi_reversal.yaml")
    start        : 시작 날짜 (예: "2020-01-01")
    end          : 종료 날짜 (예: "2024-12-31")
    initial_cash : 초기 투자금 (예: 10000)

    Returns
    -------
    dict — 주요 지표 딕셔너리 (CAGR, Sharpe, MDD, 승률 등)
    """
    print(f"\n[1/4] Fetching OHLCV data for {ticker} ({start} ~ {end}) ...")
    df = fetch_ohlcv(ticker, start=start, end=end)
    print(f"       -> {len(df)} trading days loaded.")

    print(f"\n[2/4] Fetching investor flow data ...")
    flow = fetch_investor_flow(ticker, start=start, end=end)
    print(f"       -> Daily: {len(flow.get('daily', []))} rows")

    print(f"\n[3/4] Fetching financial statements ...")
    fin = fetch_financials(ticker)
    annual_rows = len(fin.get("annual", []))
    quarterly_rows = len(fin.get("quarterly", []))
    print(f"       -> Annual: {annual_rows} periods, Quarterly: {quarterly_rows} periods")

    print(f"\n[4/4] Running backtest with rule: {rule_path} ...")
    result = run_backtest(df, rule_path, initial_cash=initial_cash, ticker=ticker)

    metrics = print_report(result, flow=flow, financials=fin)
    return metrics


def main() -> None:
    """CLI 진입점."""
    parser = argparse.ArgumentParser(
        description="Quant Backtest System — YAML 규칙 기반 주식 백테스트",
    )
    parser.add_argument("--ticker", type=str, default="AAPL", help="종목 티커 (기본: AAPL)")
    parser.add_argument("--rule", type=str, default="rules/rsi_reversal.yaml", help="YAML 규칙 파일 경로")
    parser.add_argument("--start", type=str, default="2020-01-01", help="시작 날짜 (기본: 2020-01-01)")
    parser.add_argument("--end", type=str, default="2024-12-31", help="종료 날짜 (기본: 2024-12-31)")
    parser.add_argument("--cash", type=float, default=10_000, help="초기 투자금 (기본: $10,000)")

    args = parser.parse_args()

    run(
        ticker=args.ticker,
        rule_path=args.rule,
        start=args.start,
        end=args.end,
        initial_cash=args.cash,
    )


if __name__ == "__main__":
    main()
