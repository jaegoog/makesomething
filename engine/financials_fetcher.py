"""
financials_fetcher.py — yfinance 기반 재무제표 수집 (분기/연간)

비유: 기업의 '성적표 수집기'.
     매출액, 영업이익 같은 손익계산서 항목과
     현금흐름표를 분기·연간으로 정리해서 돌려준다.

수집 항목:
  - 손익계산서: 매출액(Total Revenue), 영업이익(Operating Income), 당기순이익(Net Income)
  - 현금흐름표: 영업활동CF, 투자활동CF, 재무활동CF
"""

import os

import pandas as pd
import yfinance as yf

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")

INCOME_FIELDS = {
    "Total Revenue": "total_revenue",
    "Operating Income": "operating_income",
    "Net Income": "net_income",
}

CASHFLOW_FIELDS = {
    "Operating Cash Flow": "operating_cashflow",
    "Investing Cash Flow": "investing_cashflow",  # yfinance: might vary
    "Financing Cash Flow": "financing_cashflow",
}

INCOME_ALIASES = {
    "TotalRevenue": "Total Revenue",
    "OperatingIncome": "Operating Income",
    "NetIncome": "Net Income",
}

CASHFLOW_ALIASES = {
    "OperatingCashFlow": "Operating Cash Flow",
    "CashFlowFromContinuingOperatingActivities": "Operating Cash Flow",
    "InvestingCashFlow": "Investing Cash Flow",
    "CashFlowFromContinuingInvestingActivities": "Investing Cash Flow",
    "FinancingCashFlow": "Financing Cash Flow",
    "CashFlowFromContinuingFinancingActivities": "Financing Cash Flow",
}


def _extract_fields(
    raw_df: pd.DataFrame,
    field_map: dict[str, str],
    alias_map: dict[str, str],
) -> pd.DataFrame:
    """
    yfinance 원본 DataFrame에서 필요한 필드만 추출한다.

    비유: 수백 개 항목이 적힌 성적표에서 핵심 6개만 형광펜으로 표시.
    """
    result = pd.DataFrame(index=raw_df.columns)
    result.index.name = "Date"

    for yf_key, our_name in field_map.items():
        if yf_key in raw_df.index:
            result[our_name] = raw_df.loc[yf_key].values
        else:
            matched = False
            for alias, canonical in alias_map.items():
                if canonical == yf_key and alias in raw_df.index:
                    result[our_name] = raw_df.loc[alias].values
                    matched = True
                    break
            if not matched:
                result[our_name] = pd.NA

    return result.sort_index()


def fetch_financials(
    ticker: str,
    force_refresh: bool = False,
) -> dict[str, pd.DataFrame]:
    """
    종목의 분기/연간 재무제표를 가져온다.

    비유: 학생(기업)의 성적표를 '분기 성적'과 '연간 성적' 두 종류로 가져오는 것.

    Parameters
    ----------
    ticker        : 종목 티커 (예: "AAPL")
    force_refresh : True면 캐시를 무시하고 새로 다운로드

    Returns
    -------
    dict — {"annual": pd.DataFrame, "quarterly": pd.DataFrame}
           컬럼: total_revenue, operating_income, net_income,
                 operating_cashflow, investing_cashflow, financing_cashflow
    """
    os.makedirs(DATA_DIR, exist_ok=True)
    annual_path = os.path.join(DATA_DIR, f"fin_annual_{ticker}.csv")
    quarterly_path = os.path.join(DATA_DIR, f"fin_quarterly_{ticker}.csv")

    if not force_refresh and os.path.exists(annual_path) and os.path.exists(quarterly_path):
        annual = pd.read_csv(annual_path, index_col="Date", parse_dates=True)
        quarterly = pd.read_csv(quarterly_path, index_col="Date", parse_dates=True)
        if not annual.empty and not quarterly.empty:
            return {"annual": annual, "quarterly": quarterly}

    tk = yf.Ticker(ticker)

    annual_income = _extract_fields(
        tk.financials, INCOME_FIELDS, INCOME_ALIASES
    )
    annual_cf = _extract_fields(
        tk.cashflow, CASHFLOW_FIELDS, CASHFLOW_ALIASES
    )
    annual = annual_income.join(annual_cf, how="outer")

    quarterly_income = _extract_fields(
        tk.quarterly_financials, INCOME_FIELDS, INCOME_ALIASES
    )
    quarterly_cf = _extract_fields(
        tk.quarterly_cashflow, CASHFLOW_FIELDS, CASHFLOW_ALIASES
    )
    quarterly = quarterly_income.join(quarterly_cf, how="outer")

    annual.to_csv(annual_path)
    quarterly.to_csv(quarterly_path)

    return {"annual": annual, "quarterly": quarterly}
