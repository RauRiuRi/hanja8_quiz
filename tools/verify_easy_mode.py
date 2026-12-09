#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""쉬움/시험 연습 모드 문제 생성 검증 (Playwright + 로컬 http 서버)"""
import functools
import http.server
import socketserver
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent

Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True


srv = Server(("127.0.0.1", 8792), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:8792/index.html"

fails = []


def check(name, cond, extra=""):
    print(("PASS  " if cond else "FAIL  ") + name + (("  -> " + str(extra)) if extra else ""))
    if not cond:
        fails.append(name)


with sync_playwright() as p:
    exe = "/workspace/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell"
    b = p.chromium.launch(executable_path=exe, args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=2, locale="ko-KR")
    pg = ctx.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(URL)
    pg.wait_for_timeout(300)

    # ── 데이터 ──
    chars = pg.evaluate("window.HANJA.map(h => h.ch)")
    sents = pg.evaluate("Object.keys(window.EASY_SENT)")
    check("예문 50자 모두 있음", sorted(chars) == sorted(sents), sorted(set(chars) - set(sents)))

    # ── 쉬움 모드 문제 200회 ──
    res = pg.evaluate("""() => {
        const bad = [];
        const kinds = {};
        const prompts = {};
        let n = 0;
        for (let t = 0; t < 200; t++) {
            const qs = window.buildQuiz({ count: 50, mode: 'easy' });
            qs.forEach(q => {
                n++;
                kinds[q.kind] = (kinds[q.kind] || 0) + 1;
                prompts[q.prompt] = (prompts[q.prompt] || 0) + 1;
                if (q.kind === 'blank' || q.displayKind === 'blank' || String(q.display).indexOf('□') >= 0) {
                    bad.push(['blank', q.ch, q.display]);
                }
                if (!q.options || q.options.length !== 4) bad.push(['options', q.ch, q.options]);
                if (q.options.indexOf(q.answer) < 0) bad.push(['noanswer', q.ch, q.answer, q.options]);
                if (new Set(q.options).size !== q.options.length) bad.push(['dup', q.ch, q.options]);
                if (q.kind === 'sentence') {
                    const s = window.EASY_SENT[q.ch];
                    if (!s || q.display !== s.text) bad.push(['sent', q.ch]);
                    if (q.display.indexOf('[' + s.word + ']') < 0) bad.push(['sentword', q.ch]);
                    if (q.answer !== q.ch) bad.push(['sentans', q.ch]);
                    // 다른 보기 글자의 훈이 [ ] 안의 말과 겹치면 안 됨
                    q.options.filter(o => o !== q.answer).forEach(o => {
                        const h = window.HANJA.find(x => x.ch === o);
                        if (h.hun.indexOf(s.word) >= 0 || s.word.indexOf(h.hun.split(' ')[0]) >= 0) {
                            bad.push(['sentdistract', q.ch, s.word, o, h.hun]);
                        }
                    });
                }
                if (q.kind === 'read') {
                    if (q.display.length !== 2) bad.push(['readlen', q.ch, q.display]);
                }
                if (q.kind === 'hun') {
                    const hun = window.HANJA.find(x => x.ch === q.ch).hun;
                    if (q.answer !== hun) bad.push(['hunans', q.ch]);
                }
            });
        }
        return { n, bad: bad.slice(0, 10), badCount: bad.length, kinds, prompts };
    }""")
    print("   문항 수:", res["n"], "유형:", res["kinds"])
    check("쉬움 모드에 □ 빈칸 문제 없음", res["badCount"] == 0, res["bad"])
    check("쉬움 모드 4가지 유형 모두 출제", set(res["kinds"]) == {"hun", "hanja", "read", "sentence"}, res["kinds"])
    check("쉬움 모드 친근한 문제 문구", "이 한자는 무슨 뜻·소리일까요?" in res["prompts"] and "이 한자어는 어떻게 읽을까요?" in res["prompts"], res["prompts"])

    # ── 시험 연습 모드 ──
    hard = pg.evaluate("""() => {
        const kinds = {};
        let blanks = 0, bad = 0;
        for (let t = 0; t < 50; t++) {
            window.buildQuiz({ count: 50, mode: 'hard' }).forEach(q => {
                kinds[q.kind] = (kinds[q.kind] || 0) + 1;
                if (q.kind === 'blank') blanks++;
                if (q.options.length !== 4 || q.options.indexOf(q.answer) < 0) bad++;
            });
        }
        return { kinds, blanks, bad };
    }""")
    print("   시험 연습 유형:", hard["kinds"])
    check("시험 연습 모드에 빈칸 문제 있음", hard["blanks"] > 0, hard["blanks"])
    check("시험 연습 모드 보기 4개·정답 포함", hard["bad"] == 0, hard["bad"])
    check("시험 연습 모드 4가지 유형", set(hard["kinds"]) == {"hun", "hanja", "read", "blank"}, hard["kinds"])

    # ── 기본 화면 = 쉬움 ──
    pg.evaluate("localStorage.clear()")
    pg.reload()
    pg.wait_for_timeout(300)
    pg.locator("#tabQuiz").click()
    pg.wait_for_timeout(200)
    check("기본 모드 = 쉬움", "is-active" in pg.locator('.seg-btn[data-mode="easy"]').get_attribute("class"))
    check("시작 버튼 '문제 풀기 시작'", pg.locator("#startQuiz").inner_text().strip() == "문제 풀기 시작", pg.locator("#startQuiz").inner_text())
    check("유형 안내에 빈칸 없음", "빈칸" not in pg.locator("#typeList").inner_text(), pg.locator("#typeList").inner_text())
    check("난이도 설명 표시", "빈칸(□) 문제 없이" in pg.locator("#modeDesc").inner_text(), pg.locator("#modeDesc").inner_text())

    # 10문제 실제 진행
    pg.locator("#startQuiz").click()
    pg.wait_for_timeout(250)
    seen_kinds = []
    for i in range(10):
        prompt = pg.locator("#qPrompt").inner_text()
        disp = pg.locator("#qDisplay").inner_text()
        check(f"Q{i+1} □ 없음", "□" not in disp, disp[:40])
        if "어떻게 읽을까요" in prompt:
            seen_kinds.append("read")
            check(f"Q{i+1} 두 글자 한자어", len(disp.strip()) == 2, disp)
        if "어느 것일까요" in prompt:
            seen_kinds.append("hanja")
        if "무슨 뜻" in prompt:
            seen_kinds.append("hun")
        if "어울리는 한자" in prompt:
            seen_kinds.append("sentence")
        pg.locator(".opt").first.click()
        pg.wait_for_timeout(120)
        pg.locator("#nextBtn").click()
        pg.wait_for_timeout(180)
    check("결과 화면 도달", pg.locator("#quizResult").is_visible())
    print("   진행 중 본 유형:", seen_kinds)

    # ── 난이도 선택은 저장되지 않고, 앱을 새로 열면 항상 쉬움 ──
    pg.locator("#resultHome").click()
    pg.wait_for_timeout(250)
    pg.locator("#tabQuiz").click()
    pg.wait_for_timeout(200)
    pg.locator('.seg-btn[data-mode="hard"]').click()
    pg.wait_for_timeout(200)
    check("시험 연습 선택 시 버튼 문구", pg.locator("#startQuiz").inner_text().strip() == "시험 시작", pg.locator("#startQuiz").inner_text())
    pg.reload()
    pg.wait_for_timeout(350)
    pg.locator("#tabQuiz").click()
    pg.wait_for_timeout(200)
    check("새로 열면 다시 쉬움", "is-active" in pg.locator('.seg-btn[data-mode="easy"]').get_attribute("class"), pg.locator("#startQuiz").inner_text())

    check("JS 오류 없음", len(errors) == 0, errors[:3])
    b.close()

srv.shutdown()
print("\n==== " + ("전체 통과" if not fails else f"실패 {len(fails)}건: {fails}") + " ====")
raise SystemExit(1 if fails else 0)
