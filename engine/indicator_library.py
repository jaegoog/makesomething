"""
indicator_library.py — 기술적 지표 계산 함수 중앙 저장소

비유: 주식 '체온계 모음'. 각 함수는 서로 다른 체온계로,
     차트 데이터(OHLCV)를 넣으면 그 순간의 '건강 수치'를 돌려준다.

Rule Engine이 YAML에 적힌 지표 이름(SMA, RSI 등)을
이 파일의 함수에 매핑해서 호출한다.
"""

import numpy as np
import pandas as pd


def compute_sma(df: pd.DataFrame, period: int = 20) -> pd.Series:
    """
    SMA (Simple Moving Average, 단순이동평균)

    비유: 최근 N일간 종가의 평균을 '줄 세우기'한 값.
         가격이 이 줄 위에 있으면 상승 추세, 아래면 하락 추세.

    Parameters
    ----------
    df     : OHLCV DataFrame (Close 컬럼 필수)
    period : 이동평균 기간 (기본 20일)
    """
    return df["Close"].rolling(window=period).mean()


def compute_rsi(df: pd.DataFrame, period: int = 14) -> pd.Series:
    """
    RSI (Relative Strength Index, 상대강도지수)

    비유: 0~100 사이의 '과열 게이지'.
         70 이상이면 과매수(너무 많이 올랐다),
         30 이하면 과매도(너무 많이 떨어졌다).

    Parameters
    ----------
    df     : OHLCV DataFrame (Close 컬럼 필수)
    period : RSI 계산 기간 (기본 14일)
    """
    delta = df["Close"].diff()
    gain = delta.clip(lower=0)
    loss = -delta.clip(upper=0)

    avg_gain = gain.ewm(alpha=1 / period, min_periods=period).mean()
    avg_loss = loss.ewm(alpha=1 / period, min_periods=period).mean()

    rs = avg_gain / avg_loss.replace(0, np.nan)
    rsi = 100 - (100 / (1 + rs))
    return rsi


def compute_mfi(df: pd.DataFrame, period: int = 14) -> pd.Series:
    """
    MFI (Money Flow Index, 자금흐름지수)

    비유: RSI와 비슷하지만 '거래량'까지 함께 본다.
         돈이 실제로 얼마나 들어오고 나가는지 측정하는 혈압계.
         80 이상 = 과매수, 20 이하 = 과매도.

    Parameters
    ----------
    df     : OHLCV DataFrame (High, Low, Close, Volume 필수)
    period : MFI 계산 기간 (기본 14일)
    """
    typical_price = (df["High"] + df["Low"] + df["Close"]) / 3
    raw_money_flow = typical_price * df["Volume"]

    positive_flow = pd.Series(0.0, index=df.index)
    negative_flow = pd.Series(0.0, index=df.index)

    tp_diff = typical_price.diff()
    positive_flow[tp_diff > 0] = raw_money_flow[tp_diff > 0]
    negative_flow[tp_diff < 0] = raw_money_flow[tp_diff < 0]

    positive_sum = positive_flow.rolling(window=period).sum()
    negative_sum = negative_flow.rolling(window=period).sum()

    money_ratio = positive_sum / negative_sum.replace(0, np.nan)
    mfi = 100 - (100 / (1 + money_ratio))
    return mfi


def compute_obv(df: pd.DataFrame, signal_period: int = 20) -> pd.Series:
    """
    OBV (On-Balance Volume, 거래량균형지표)

    비유: 가격이 오른 날의 거래량은 더하고, 내린 날은 빼서
         '매수세 vs 매도세'의 누적 점수판을 만든다.
         이 점수판의 이동평균과 비교해 추세를 판단한다.

    반환값은 OBV 값 자체가 아닌, OBV - OBV_SMA를 반환한다.
    양수면 상승 추세, 음수면 하락 추세.

    Parameters
    ----------
    df            : OHLCV DataFrame (Close, Volume 필수)
    signal_period : OBV 신호선(이동평균) 기간 (기본 20일)
    """
    direction = np.sign(df["Close"].diff())
    obv = (direction * df["Volume"]).cumsum()
    obv_signal = obv.rolling(window=signal_period).mean()
    return obv - obv_signal


INDICATOR_REGISTRY: dict[str, callable] = {
    "SMA": compute_sma,
    "RSI": compute_rsi,
    "MFI": compute_mfi,
    "OBV": compute_obv,
}


def compute_indicator(name: str, df: pd.DataFrame, params: dict) -> pd.Series:
    """
    지표 이름(문자열)으로 해당 계산 함수를 찾아 실행한다.

    비유: 체온계 선반에서 이름표를 보고 맞는 체온계를 꺼내 쓰는 것.

    Parameters
    ----------
    name   : 지표 이름 ("SMA", "RSI", "MFI", "OBV")
    df     : OHLCV DataFrame
    params : 지표별 파라미터 딕셔너리 (예: {"period": 14})
    """
    key = name.upper()
    if key not in INDICATOR_REGISTRY:
        raise ValueError(f"Unknown indicator: {name}. Available: {list(INDICATOR_REGISTRY)}")
    return INDICATOR_REGISTRY[key](df, **params)
