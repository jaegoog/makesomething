"""
portfolio.py — 포지션, 현금, P&L, 거래 로그 관리

비유: '가상 증권 계좌'.
     매수 신호가 오면 주식을 사고, 매도 신호가 오면 팔고,
     그때마다 현금 잔고와 수익/손실을 기록한다.
"""

from dataclasses import dataclass, field

import pandas as pd


@dataclass
class Trade:
    """
    하나의 거래 기록.

    비유: 통장 거래 내역 한 줄.
    """
    date: str
    action: str       # "BUY" or "SELL"
    price: float
    shares: int
    cost: float       # 수수료 포함 총 금액
    cash_after: float


@dataclass
class Portfolio:
    """
    가상 증권 계좌. 현금 잔고, 보유 주식 수, 거래 로그를 추적한다.

    비유: 게임 속 '인벤토리 + 지갑'.
         아이템(주식)을 사고팔 때마다 골드(현금)가 변하고,
         모든 거래가 로그에 기록된다.
    """
    initial_cash: float
    cash: float = 0.0
    shares: int = 0
    commission_rate: float = 0.001  # 0.1% 거래 수수료
    trades: list = field(default_factory=list)

    def __post_init__(self) -> None:
        self.cash = self.initial_cash

    def buy(self, date: str, price: float) -> bool:
        """
        보유 현금으로 최대한 매수한다 (전량 매수).

        비유: 지갑에 있는 돈을 전부 꺼내서 주식을 산다.
              수수료를 빼고 살 수 있는 최대 수량을 계산.

        Returns
        -------
        bool — 매수가 실행되었으면 True
        """
        if self.shares > 0:
            return False

        affordable = self.cash * (1 - self.commission_rate)
        num_shares = int(affordable // price)

        if num_shares <= 0:
            return False

        cost = num_shares * price
        commission = cost * self.commission_rate
        total_cost = cost + commission

        self.cash -= total_cost
        self.shares += num_shares
        self.trades.append(Trade(
            date=str(date),
            action="BUY",
            price=price,
            shares=num_shares,
            cost=total_cost,
            cash_after=self.cash,
        ))
        return True

    def sell(self, date: str, price: float) -> bool:
        """
        보유 주식을 전량 매도한다.

        비유: 가지고 있는 주식을 전부 팔아서 현금으로 바꾼다.

        Returns
        -------
        bool — 매도가 실행되었으면 True
        """
        if self.shares <= 0:
            return False

        revenue = self.shares * price
        commission = revenue * self.commission_rate
        net_revenue = revenue - commission

        self.cash += net_revenue
        sold_shares = self.shares
        self.shares = 0
        self.trades.append(Trade(
            date=str(date),
            action="SELL",
            price=price,
            shares=sold_shares,
            cost=commission,
            cash_after=self.cash,
        ))
        return True

    def total_value(self, current_price: float) -> float:
        """현재 총 자산 = 현금 + 보유 주식 시가."""
        return self.cash + self.shares * current_price

    def trade_log_df(self) -> pd.DataFrame:
        """거래 로그를 DataFrame으로 반환한다."""
        if not self.trades:
            return pd.DataFrame(columns=["date", "action", "price", "shares", "cost", "cash_after"])
        return pd.DataFrame([
            {
                "date": t.date,
                "action": t.action,
                "price": t.price,
                "shares": t.shares,
                "cost": t.cost,
                "cash_after": t.cash_after,
            }
            for t in self.trades
        ])
