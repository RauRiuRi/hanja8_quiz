#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""hanja8_quiz 데이터 검증: 50자 여부, 필수 필드, 대표 단어 2개 이상, 중복 검사."""
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
src = (ROOT / "data.js").read_text(encoding="utf-8")

m = re.search(r"const HANJA = (\[.*?\n\]);", src, re.S)
if not m:
    print("FAIL: HANJA 배열을 찾을 수 없음")
    sys.exit(1)
data = json.loads(m.group(1))

errors = []
warnings = []

# 1) 개수
if len(data) != 50:
    errors.append(f"한자 수가 {len(data)}자 (50자여야 함)")

# 2) 필수 필드 / 타입
required = ["ch", "hun", "radical", "radicalHun", "radicalStrokes", "strokes", "cat", "words"]
for i, h in enumerate(data):
    for k in required:
        if k not in h or h[k] in (None, "", []):
            errors.append(f"{i}번 항목 '{k}' 누락: {h.get('ch')}")
    if len(h["ch"]) != 1:
        errors.append(f"한자가 1글자가 아님: {h['ch']}")
    if len(h["words"]) < 2:
        errors.append(f"{h['ch']}: 대표 단어가 {len(h['words'])}개 (2개 이상 필요)")
    for w in h["words"]:
        if len(w) != 2 or not w[0] or not w[1]:
            errors.append(f"{h['ch']}: 단어 형식 오류 {w}")
        elif h["ch"] not in w[0]:
            errors.append(f"{h['ch']}: '{w[0]}'에 해당 한자가 없음")
    if not isinstance(h["strokes"], int) or not (1 <= h["strokes"] <= 30):
        errors.append(f"{h['ch']}: 총획 값 이상 {h['strokes']}")
    if not isinstance(h["radicalStrokes"], int) or not (1 <= h["radicalStrokes"] <= 17):
        errors.append(f"{h['ch']}: 부수획 값 이상 {h['radicalStrokes']}")
    if h["cat"] not in {"num", "family", "nature", "school", "shape"}:
        errors.append(f"{h['ch']}: 분류 값 이상 {h['cat']}")

# 3) 중복
chars = [h["ch"] for h in data]
dups = sorted({c for c in chars if chars.count(c) > 1})
if dups:
    errors.append(f"한자 중복: {dups}")
huns = [h["hun"] for h in data]
if len(set(huns)) != len(huns):
    errors.append("훈음 중복 항목 있음")

# 4) brief가 지정한 50자와 일치하는지
brief = "校敎九國軍金南女年大東六萬母木門民白父北四山三生西先小水室十五王外月二人一日長弟中靑寸七土八學韓兄火"
brief_set = set(brief)
if len(brief_set) != 50:
    errors.append(f"brief 기준 목록이 {len(brief_set)}자")
missing = brief_set - set(chars)
extra = set(chars) - brief_set
if missing:
    errors.append(f"누락된 한자: {''.join(sorted(missing))}")
if extra:
    errors.append(f"목록에 없는 한자: {''.join(sorted(extra))}")

# 5) 분류 집계
cats = {}
for h in data:
    cats[h["cat"]] = cats.get(h["cat"], 0) + 1

# 6) 부수/획수 참고 경고 (외부 대조 없이 자체 일관성만)
for h in data:
    if h["radicalStrokes"] >= h["strokes"] and h["radical"] != h["ch"]:
        warnings.append(f"{h['ch']}: 부수획({h['radicalStrokes']}) >= 총획({h['strokes']})")
    if h["radical"] == h["ch"] and h["radicalStrokes"] != h["strokes"]:
        errors.append(f"{h['ch']}: 자기 자신이 부수인데 부수획과 총획이 다름")

print(f"검증 대상: {len(data)}자")
print("분류:", ", ".join(f"{k} {v}자" for k, v in sorted(cats.items())))
print("총획 범위:", min(h["strokes"] for h in data), "~", max(h["strokes"] for h in data))
print("단어 수:", sum(len(h["words"]) for h in data), "개")
if warnings:
    print("\n참고:")
    for w in warnings:
        print(" -", w)
if errors:
    print("\n실패:")
    for e in errors:
        print(" -", e)
    sys.exit(1)
print("\nOK: 50자 · 필수 필드 · 대표 단어 2개 이상 · 중복 없음 모두 통과")
