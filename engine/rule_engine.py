"""
rule_engine.py — YAML 규칙 파싱 & 조건 평가 & 매수/매도 신호 생성

비유: '심판관'. 사용자가 YAML 파일에 적어 둔 '경기 규칙'을 읽고,
     매일의 차트 데이터를 보면서 "매수!", "매도!", "대기!" 판정을 내린다.

사용자는 rules/*.yaml 파일만 수정하면 되고, 코드는 건드리지 않는다.
"""

import operator as op
from pathlib import Path

import pandas as pd
import yaml

from engine.indicator_library import compute_indicator

OPERATOR_MAP: dict[str, callable] = {
    "<": op.lt,
    "<=": op.le,
    ">": op.gt,
    ">=": op.ge,
    "==": op.eq,
    "!=": op.ne,
}


def load_rule(rule_path: str) -> dict:
    """
    YAML 규칙 파일을 읽어 딕셔너리로 반환한다.

    비유: 경기 규칙서를 열어서 내용을 한국어로 번역하는 단계.
    """
    path = Path(rule_path)
    if not path.exists():
        raise FileNotFoundError(f"Rule file not found: {rule_path}")
    with open(path, "r", encoding="utf-8") as f:
        return yaml.safe_load(f)


def _evaluate_single_condition(df: pd.DataFrame, condition: dict) -> pd.Series:
    """
    단일 조건 하나를 평가하여 불리언 시리즈를 반환한다.

    비유: "MFI가 25 미만이면 True" 같은 하나의 판정 기준을 적용.
    """
    indicator_name = condition["indicator"]
    params = condition.get("params", {})
    operator_str = condition["operator"]
    threshold = condition["value"]

    if operator_str not in OPERATOR_MAP:
        raise ValueError(f"Unknown operator: {operator_str}. Available: {list(OPERATOR_MAP)}")

    indicator_values = compute_indicator(indicator_name, df, params)
    compare_fn = OPERATOR_MAP[operator_str]
    return compare_fn(indicator_values, threshold)


def _evaluate_condition_group(df: pd.DataFrame, group: dict) -> pd.Series:
    """
    여러 조건을 AND 또는 OR로 결합하여 최종 불리언 시리즈를 반환한다.

    비유: 심판 여러 명이 동시에 판정을 내리고,
         AND면 '만장일치', OR면 '과반수(1명이라도)' 기준으로 최종 결정.
    """
    logic = group.get("logic", "AND").upper()
    conditions = group.get("conditions", [])

    if not conditions:
        return pd.Series(False, index=df.index)

    masks = [_evaluate_single_condition(df, c) for c in conditions]

    if logic == "AND":
        combined = masks[0]
        for m in masks[1:]:
            combined = combined & m
        return combined

    if logic == "OR":
        combined = masks[0]
        for m in masks[1:]:
            combined = combined | m
        return combined

    raise ValueError(f"Unknown logic: {logic}. Use 'AND' or 'OR'.")


def generate_signals(df: pd.DataFrame, rule_path: str) -> pd.Series:
    """
    YAML 규칙 파일을 읽고, OHLCV 데이터에 적용하여
    매수(1) / 매도(-1) / 홀드(0) 신호 시리즈를 반환한다.

    비유: 심판관이 규칙서를 펴고 → 매일 차트를 보고 → 판정표를 작성.

    Parameters
    ----------
    df        : OHLCV DataFrame
    rule_path : YAML 규칙 파일 경로

    Returns
    -------
    pd.Series — 인덱스는 날짜, 값은 1(매수) / -1(매도) / 0(홀드)
    """
    rule = load_rule(rule_path)

    buy_mask = _evaluate_condition_group(df, rule.get("buy_conditions", {}))
    sell_mask = _evaluate_condition_group(df, rule.get("sell_conditions", {}))

    signals = pd.Series(0, index=df.index)
    signals[buy_mask] = 1
    signals[sell_mask] = -1

    conflict = buy_mask & sell_mask
    signals[conflict] = 0

    return signals
