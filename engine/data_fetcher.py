"""
data_fetcher.py — yfinance OHLCV 래퍼 + CSV 로컬 캐시

비유: 주식 시장의 '과거 일기장'을 가져오는 택배 기사.
     한 번 배달하면 data/ 폴더에 사본을 두고,
     다음에 같은 걸 달라고 하면 택배 대신 사본을 꺼내 준다.
"""

import os
import hashlib

import pandas as pd
import yfinance as yf

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")


def _cache_path(ticker: str, start: str, end: str) -> str:
    """캐시 파일 경로를 생성한다. 같은 종목·기간이면 같은 파일명이 나온다."""
    key = f"{ticker}_{start}_{end}"
    hashed = hashlib.md5(key.encode()).hexdigest()[:10]
    return os.path.join(DATA_DIR, f"ohlcv_{ticker}_{hashed}.csv")


def fetch_ohlcv(
    ticker: str,
    start: str,
    end: str,
    force_refresh: bool = False,
) -> pd.DataFrame:
    """
    종목의 OHLCV(시가·고가·저가·종가·거래량) 일봉 데이터를 가져온다.

    비유: 도서관에 가서 "AAPL 2020~2024 가격 기록부"를 빌리되,
         이미 복사해 둔 게 있으면 다시 안 간다.

    Parameters
    ----------
    ticker : 종목 티커 (예: "AAPL", "MSFT")
    start  : 시작 날짜 (예: "2020-01-01")
    end    : 종료 날짜 (예: "2024-12-31")
    force_refresh : True면 캐시를 무시하고 새로 다운로드

    Returns
    -------
    pd.DataFrame — Date 인덱스, Open/High/Low/Close/Volume 컬럼
    """
    os.makedirs(DATA_DIR, exist_ok=True)
    path = _cache_path(ticker, start, end)

    if not force_refresh and os.path.exists(path):
        df = pd.read_csv(path, index_col="Date", parse_dates=True)
        if not df.empty:
            return df

    raw = yf.download(ticker, start=start, end=end, auto_adjust=True, progress=False)

    if raw.empty:
        raise ValueError(f"yfinance returned no data for {ticker} ({start}~{end})")

    if isinstance(raw.columns, pd.MultiIndex):
        raw.columns = raw.columns.get_level_values(0)

    df = raw[["Open", "High", "Low", "Close", "Volume"]].copy()
    df.index.name = "Date"
    df.to_csv(path)
    return df
