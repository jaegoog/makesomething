"""
backtest_engine.py — 시뮬레이션 코어

비유: '타임머신 거래 시뮬레이터'.
     과거 차트를 하루씩 되감으면서, Rule Engine이 내린 판정(매수/매도)대로
     가상 계좌에서 실제로 거래를 실행하고 수익률을 기록한다.
"""

from dataclasses import dataclass

import numpy as np
import pandas as pd

from engine.portfolio import Portfolio
from engine.rule_engine import generate_signals


@dataclass
class BacktestResult:
    """
    백테스트 실행 결과를 담는 데이터 클래스.

    비유: 시뮬레이션이 끝난 뒤 받는 '성적표'.
    """
    ticker: str
    rule_path: str
    initial_cash: float
    final_value: float
    portfolio: Portfolio
    daily_values: pd.Series    # 날짜별 총 자산 가치
    daily_returns: pd.Series   # 날짜별 수익률
    signals: pd.Series         # 날짜별 신호 (1 / -1 / 0)
    ohlcv: pd.DataFrame        # 원본 OHLCV 데이터


def run_backtest(
    df: pd.DataFrame,
    rule_path: str,
    initial_cash: float = 10_000,
    commission_rate: float = 0.001,
    ticker: str = "",
) -> BacktestResult:
    """
    OHLCV 데이터와 YAML 규칙을 받아 백테스트를 실행한다.

    비유: 타임머신에 탑승 → 과거 첫날부터 마지막 날까지 하루씩 이동
         → 매일 심판관(Rule Engine)의 판정을 듣고 → 가상 계좌에서 거래
         → 도착 후 총 성적표 발급.

    Parameters
    ----------
    df              : OHLCV DataFrame (Date 인덱스)
    rule_path       : YAML 규칙 파일 경로
    initial_cash    : 초기 투자금 (기본 $10,000)
    commission_rate : 거래 수수료율 (기본 0.1%)
    ticker          : 종목 티커 (리포트용)

    Returns
    -------
    BacktestResult — 시뮬레이션 결과 객체
    """
    signals = generate_signals(df, rule_path)
    portfolio = Portfolio(initial_cash=initial_cash, commission_rate=commission_rate)

    daily_values = pd.Series(dtype=float, index=df.index)

    for date, row in df.iterrows():
        price = row["Close"]
        signal = signals.loc[date]

        if signal == 1:
            portfolio.buy(date, price)
        elif signal == -1:
            portfolio.sell(date, price)

        daily_values[date] = portfolio.total_value(price)

    final_price = df["Close"].iloc[-1]
    final_value = portfolio.total_value(final_price)

    daily_returns = daily_values.pct_change().fillna(0)

    return BacktestResult(
        ticker=ticker,
        rule_path=rule_path,
        initial_cash=initial_cash,
        final_value=final_value,
        portfolio=portfolio,
        daily_values=daily_values,
        daily_returns=daily_returns,
        signals=signals,
        ohlcv=df,
    )
