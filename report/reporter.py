"""
reporter.py — 백테스트 결과 리포트 출력

비유: 시뮬레이션이 끝난 뒤 받는 '종합 성적표'.
     수익률, 안전성 지표를 숫자로 보여주고,
     차트로 시각화까지 해준다.

지표 목록:
  - CAGR     : 연환산 복리 수익률
  - Sharpe   : 위험 대비 수익 효율 (높을수록 좋음)
  - MDD      : 최대 낙폭 (낮을수록 안전)
  - Win Rate : 수익 거래 비율
  - Total Trades : 총 거래 횟수
"""

from typing import Optional

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.dates as mdates

from engine.backtest_engine import BacktestResult


def _compute_cagr(initial: float, final: float, years: float) -> float:
    """
    CAGR (Compound Annual Growth Rate, 연환산 복리 수익률)

    비유: "매년 평균 몇 % 복리로 불어났는가"를 한 숫자로 요약.
    """
    if years <= 0 or initial <= 0:
        return 0.0
    return (final / initial) ** (1 / years) - 1


def _compute_sharpe(daily_returns: pd.Series, risk_free_rate: float = 0.02) -> float:
    """
    Sharpe Ratio (샤프 비율)

    비유: "위험 1단위를 감수할 때 얼마나 보상받는가".
         높을수록 효율적인 투자. 1 이상이면 양호, 2 이상이면 우수.
    """
    excess = daily_returns - risk_free_rate / 252
    if excess.std() == 0:
        return 0.0
    return float(np.sqrt(252) * excess.mean() / excess.std())


def _compute_mdd(daily_values: pd.Series) -> float:
    """
    MDD (Maximum Drawdown, 최대 낙폭)

    비유: 자산이 고점에서 최대 몇 % 떨어졌는가.
         -20%면 "고점 대비 20% 빠졌다"는 뜻.
    """
    peak = daily_values.cummax()
    drawdown = (daily_values - peak) / peak
    return float(drawdown.min())


def _compute_win_rate(portfolio) -> tuple[float, int, int]:
    """
    승률 계산.

    비유: 전체 매매 중 돈을 번 거래가 몇 퍼센트인가.

    Returns
    -------
    (win_rate, win_count, total_round_trips)
    """
    trades = portfolio.trades
    buy_price = None
    wins = 0
    total = 0

    for t in trades:
        if t.action == "BUY":
            buy_price = t.price
        elif t.action == "SELL" and buy_price is not None:
            total += 1
            if t.price > buy_price:
                wins += 1
            buy_price = None

    rate = wins / total if total > 0 else 0.0
    return rate, wins, total


def print_report(
    result: BacktestResult,
    flow: Optional[dict] = None,
    financials: Optional[dict] = None,
) -> dict:
    """
    백테스트 결과를 콘솔에 출력하고 차트를 그린다.

    비유: 시험이 끝난 뒤 성적표를 인쇄하고 그래프를 붙이는 것.

    Parameters
    ----------
    result     : BacktestResult 객체
    flow       : fetch_investor_flow() 반환값 (선택)
    financials : fetch_financials() 반환값 (선택)

    Returns
    -------
    dict — 주요 지표 딕셔너리
    """
    days = (result.ohlcv.index[-1] - result.ohlcv.index[0]).days
    years = days / 365.25

    cagr = _compute_cagr(result.initial_cash, result.final_value, years)
    sharpe = _compute_sharpe(result.daily_returns)
    mdd = _compute_mdd(result.daily_values)
    win_rate, wins, total_trades = _compute_win_rate(result.portfolio)
    total_return = (result.final_value / result.initial_cash - 1) * 100

    print("\n" + "=" * 60)
    print(f"  BACKTEST REPORT : {result.ticker}")
    print(f"  Rule : {result.rule_path}")
    print("=" * 60)
    print(f"  Period        : {result.ohlcv.index[0].date()} ~ {result.ohlcv.index[-1].date()} ({days} days)")
    print(f"  Initial Cash  : ${result.initial_cash:,.2f}")
    print(f"  Final Value   : ${result.final_value:,.2f}")
    print(f"  Total Return  : {total_return:+.2f}%")
    print(f"  CAGR          : {cagr * 100:+.2f}%")
    print(f"  Sharpe Ratio  : {sharpe:.2f}")
    print(f"  Max Drawdown  : {mdd * 100:.2f}%")
    print(f"  Win Rate      : {win_rate * 100:.1f}% ({wins}/{total_trades} trades)")
    print("=" * 60)

    trade_log = result.portfolio.trade_log_df()
    if not trade_log.empty:
        print("\n  TRADE LOG (recent 10):")
        print(trade_log.tail(10).to_string(index=False))

    _plot_charts(result, flow, financials)

    return {
        "cagr": cagr,
        "sharpe": sharpe,
        "mdd": mdd,
        "win_rate": win_rate,
        "total_return_pct": total_return,
        "total_trades": total_trades,
    }


def _plot_charts(
    result: BacktestResult,
    flow: Optional[dict] = None,
    financials: Optional[dict] = None,
) -> None:
    """
    종합 차트를 그린다.

    서브플롯 구성:
      1. 가격 + 매수/매도 포인트
      2. 포트폴리오 가치 추이
      3. 기관/개인 흐름 (flow가 있을 때)
      4. 재무제표 (financials가 있을 때)
    """
    has_flow = flow is not None and "daily" in flow and not flow["daily"].empty
    has_fin = financials is not None and "quarterly" in financials and not financials["quarterly"].empty

    num_plots = 2
    if has_flow:
        num_plots += 1
    if has_fin:
        num_plots += 1

    fig, axes = plt.subplots(num_plots, 1, figsize=(14, 4 * num_plots), sharex=False)
    if num_plots == 1:
        axes = [axes]

    ax_idx = 0

    ax = axes[ax_idx]
    ax.plot(result.ohlcv.index, result.ohlcv["Close"], label="Close", color="gray", alpha=0.7)
    buy_dates = result.signals[result.signals == 1].index
    sell_dates = result.signals[result.signals == -1].index
    buy_prices = result.ohlcv.loc[result.ohlcv.index.isin(buy_dates), "Close"]
    sell_prices = result.ohlcv.loc[result.ohlcv.index.isin(sell_dates), "Close"]
    ax.scatter(buy_prices.index, buy_prices, marker="^", color="green", s=60, label="BUY", zorder=5)
    ax.scatter(sell_prices.index, sell_prices, marker="v", color="red", s=60, label="SELL", zorder=5)
    ax.set_title(f"{result.ticker} — Price & Signals")
    ax.set_ylabel("Price ($)")
    ax.legend(loc="upper left")
    ax.grid(True, alpha=0.3)
    ax_idx += 1

    ax = axes[ax_idx]
    ax.plot(result.daily_values.index, result.daily_values, color="royalblue", label="Portfolio Value")
    ax.axhline(y=result.initial_cash, color="gray", linestyle="--", alpha=0.5, label="Initial Cash")
    ax.set_title("Portfolio Value Over Time")
    ax.set_ylabel("Value ($)")
    ax.legend(loc="upper left")
    ax.grid(True, alpha=0.3)
    ax_idx += 1

    if has_flow:
        ax = axes[ax_idx]
        daily = flow["daily"]
        if "institutional_sell_pressure" in daily.columns and "retail_volume_est" in daily.columns:
            ax.bar(daily.index, daily["institutional_sell_pressure"], alpha=0.6, label="Institutional (Short)", color="crimson", width=1)
            ax.bar(daily.index, daily["retail_volume_est"], alpha=0.4, label="Retail (Est.)", color="steelblue", width=1)
            ax.set_title("Investor Flow — Institutional vs Retail (Daily)")
            ax.set_ylabel("Volume")
            ax.legend(loc="upper left")
            ax.grid(True, alpha=0.3)
        ax_idx += 1

    if has_fin:
        ax = axes[ax_idx]
        q = financials["quarterly"]
        cols_to_plot = [c for c in ["total_revenue", "operating_income", "net_income"] if c in q.columns]
        if cols_to_plot:
            q[cols_to_plot].plot(kind="bar", ax=ax, width=0.7)
            ax.set_title("Quarterly Financials — Income Statement")
            ax.set_ylabel("USD")
            tick_labels = [d.strftime("%Y-%m") if hasattr(d, "strftime") else str(d)[:7] for d in q.index]
            ax.set_xticklabels(tick_labels, rotation=45)
            ax.legend(loc="upper left")
            ax.grid(True, alpha=0.3)
        ax_idx += 1

    plt.tight_layout()

    import os
    out_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
    os.makedirs(out_dir, exist_ok=True)
    chart_path = os.path.join(out_dir, f"report_{result.ticker}.png")
    fig.savefig(chart_path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    print(f"\n  Chart saved to: {chart_path}")
