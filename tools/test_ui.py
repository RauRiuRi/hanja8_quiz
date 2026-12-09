#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""hanja8_quiz UI 자동 점검 (Playwright + 로컬 http 서버)"""
import functools
import os
import http.server
import socketserver
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(os.environ.get("HANJA_SHOTS", str(ROOT.parent / "hanja8_quiz_screens")))
OUT.mkdir(parents=True, exist_ok=True)

Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True


srv = Server(("127.0.0.1", 8791), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:8791/index.html"

fails = []


def read_state(pg):
    return pg.evaluate("window.HANJA.map(h => ({ch:h.ch, hun:h.hun, words:h.words}))")


def answer_correctly(pg, data=None):
    """테스트용으로 주입한 훅에서 현재 문제의 정답을 읽어 그 선택지를 누른다."""
    q = pg.evaluate("""() => {
        var z = window.__getQuiz && window.__getQuiz();
        if (!z) return null;
        var q = z.questions[z.index];
        return q ? { answer: q.answer, kind: q.kind } : null;
    }""")
    if not q:
        raise AssertionError("현재 문제를 읽지 못함")
    opts = pg.locator(".opt .opt-text").all_inner_texts()
    if q["answer"] not in opts:
        raise AssertionError("정답이 선택지에 없음: %r / %r" % (q["answer"], opts))
    pg.locator(".opt").nth(opts.index(q["answer"])).click()
    pg.wait_for_timeout(110)
    marked = pg.locator(".opt.is-correct .opt-text").inner_text()
    if marked != q["answer"]:
        raise AssertionError("채점 표시 불일치: %r vs %r" % (marked, q["answer"]))
    return q["answer"]


def check(name, cond, extra=""):
    print(("PASS  " if cond else "FAIL  ") + name + (("  -> " + str(extra)) if extra else ""))
    if not cond:
        fails.append(name)


with sync_playwright() as p:
    exe = "/workspace/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell"
    b = p.chromium.launch(executable_path=exe, args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=2, locale="ko-KR")

    # 배포 파일은 그대로 두고, 테스트할 때만 app.js 응답에 현재 문제를 읽는 훅을 주입한다.
    def inject_hook(route):
        resp = route.fetch()
        body = resp.text()
        body = body.replace(
            "var quiz = null;",
            "var quiz = null; window.__getQuiz = function () { return quiz; };",
            1,
        )
        route.fulfill(response=resp, body=body)

    ctx.route("**/app.js*", inject_hook)
    pg = ctx.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("console", lambda m: errors.append("console:" + m.text) if m.type == "error" else None)

    pg.goto(URL)
    pg.wait_for_timeout(300)

    # ── 1. 학습표 기본 ──
    check("학습표 카드 50개", pg.locator(".card").count() == 50, pg.locator(".card").count())
    check("필터 칩 6개", pg.locator(".chip").count() == 6)
    check("훈음 표시", "학교 교" in pg.locator(".card").first.inner_text())
    check("다중 훈음 카드는 대표 훈음만", "북녘 북" in pg.locator('.card[data-ch="北"]').inner_text())

    # ── 2. 필터 ──
    pg.locator('.chip[data-filter="nature"]').click()
    pg.wait_for_timeout(150)
    check("자연·방위 필터 15자", pg.locator(".card").count() == 15, pg.locator(".card").count())
    check("필터 라벨", "자연·방위 15자" in pg.locator("#gridCount").inner_text(), pg.locator("#gridCount").inner_text())
    pg.screenshot(path=str(OUT / "02_filter.png"), full_page=True)
    pg.locator('.chip[data-filter="all"]').click()
    pg.wait_for_timeout(120)

    # ── 3. 훈음 가리기 ──
    pg.locator("#hideToggle").click()
    pg.wait_for_timeout(120)
    check("훈음 가리기", pg.locator(".card-hun").first.inner_text().strip() == "??")
    check("토글 상태", pg.locator("#hideToggle").get_attribute("aria-checked") == "true")
    pg.screenshot(path=str(OUT / "03_hide.png"))
    pg.locator("#hideToggle").click()
    pg.wait_for_timeout(120)

    # ── 4. 상세 시트 ──
    pg.locator('.card[data-ch="校"]').click()
    pg.wait_for_timeout(250)
    check("시트 열림", pg.locator("#sheet").is_visible())
    check("상세 한자", pg.locator("#sheetHanja").inner_text() == "校")
    check("상세 훈음", pg.locator("#sheetHun").inner_text() == "학교 교")
    check("부수 태그", "木" in pg.locator("#sheetTags").inner_text() and "10획" in pg.locator("#sheetTags").inner_text(), pg.locator("#sheetTags").inner_text())
    check("대표 단어", "學校" in pg.locator("#sheetWords").inner_text() and "교문" in pg.locator("#sheetWords").inner_text())
    pg.screenshot(path=str(OUT / "04_detail.png"))
    pg.locator("#btnDone").click()
    pg.wait_for_timeout(150)
    check("학습 완료 표시", "학습 완료 ✓" in pg.locator("#btnDone").inner_text())
    pg.locator("#sheetClose").click()
    pg.wait_for_timeout(250)
    check("시트 닫힘", not pg.locator("#sheet").is_visible())
    check("카드 완료 표시", "is-done" in pg.locator('.card[data-ch="校"]').get_attribute("class"))
    check("상단 진도 1", pg.locator("#topProgress .tp-num").inner_text() == "1")

    # ── 5. 뒤로가기: 상세 → 학습표 ──
    pg.locator('.card[data-ch="國"]').click()
    pg.wait_for_timeout(200)
    pg.go_back()
    pg.wait_for_timeout(300)
    check("뒤로가기로 시트 닫힘", not pg.locator("#sheet").is_visible())
    check("뒤로가기 후 앱 유지", pg.locator("#cardGrid").is_visible())

    # ── 6. 모의시험 10문제 ──
    pg.locator('#tabQuiz').click()
    pg.wait_for_timeout(150)
    check("시험 설정 표시", pg.locator("#startQuiz").is_visible())
    check("문항수 기본 10", "is-active" in pg.locator('.seg-btn[data-count="10"]').get_attribute("class"))
    pg.screenshot(path=str(OUT / "05_quiz_setup.png"), full_page=True)
    pg.locator("#startQuiz").click()
    pg.wait_for_timeout(250)
    check("퀴즈 화면 열림", pg.locator("#quizScreen").is_visible())
    check("1번 문제", pg.locator("#quizIndex").inner_text() == "1")
    check("선택지 4개", pg.locator(".opt").count() == 4)
    pg.screenshot(path=str(OUT / "06_quiz_question.png"))

    first_q = pg.locator("#qPrompt").inner_text()
    pg.locator(".opt").nth(1).click()
    pg.wait_for_timeout(200)
    check("즉시 피드백", pg.locator("#qFeedback").is_visible())
    check("해설에 부수/획수", "부수" in pg.locator("#qFeedback").inner_text() and "총" in pg.locator("#qFeedback").inner_text())
    check("선택지 잠금", pg.locator(".opt").first.is_disabled())
    pg.screenshot(path=str(OUT / "07_quiz_feedback.png"))

    # 10문제 끝까지
    for i in range(10):
        if i > 0:
            pg.wait_for_timeout(80)
            check(f"{i+1}번 문제 표시", pg.locator("#quizIndex").inner_text() == str(i + 1), pg.locator("#quizIndex").inner_text())
            pg.locator(".opt").first.click()
            pg.wait_for_timeout(120)
        pg.locator("#nextBtn").click()
        pg.wait_for_timeout(220)

    check("결과 화면", pg.locator("#quizResult").is_visible())
    score_txt = pg.locator("#resultScore").inner_text()
    total_txt = pg.locator("#resultTotal").inner_text()
    check("결과 점수 표시", total_txt == "10" and score_txt.isdigit(), f"{score_txt}/{total_txt}")
    pg.screenshot(path=str(OUT / "08_result.png"), full_page=True)

    # ── 7. 결과에서 틀린 한자 상세 → 뒤로 → 결과 유지 ──
    if pg.locator(".rw-chip").count() > 0:
        pg.locator(".rw-chip").first.click()
        pg.wait_for_timeout(250)
        check("결과에서 상세 열림", pg.locator("#sheet").is_visible())
        pg.go_back()
        pg.wait_for_timeout(300)
        check("상세 닫고 결과 유지", pg.locator("#quizResult").is_visible() and not pg.locator("#sheet").is_visible())

    # ── 8. 결과에서 뒤로가기 → 설정 화면 ──
    pg.go_back()
    pg.wait_for_timeout(300)
    check("결과에서 뒤로가면 앱 유지", pg.locator("#quizScreen").is_hidden() and pg.locator("#startQuiz").is_visible())

    # ── 9. 오답노트 ──
    pg.locator("#tabNotes").click()
    pg.wait_for_timeout(200)
    wrong_rows = pg.locator(".note-row").count()
    check("오답노트 행 = 틀린 한자 수", wrong_rows == int(pg.locator("#statWrong").inner_text()), (wrong_rows, pg.locator("#statWrong").inner_text()))
    check("오답노트 훈음/설명 분리", "\n" in pg.locator(".note-row .nr-main").first.inner_text(), repr(pg.locator(".note-row .nr-main").first.inner_text()))
    print("   오답 한자 수:", wrong_rows)
    pg.screenshot(path=str(OUT / "09_notes.png"), full_page=True)

    # ── 9-1. 즐겨찾기 ──
    pg.locator(".note-row").first.click()
    pg.wait_for_timeout(250)
    pg.locator("#btnFav").click()
    pg.wait_for_timeout(120)
    check("즐겨찾기 켜짐", "즐겨찾기됨" in pg.locator("#btnFav").inner_text())
    pg.locator("#sheetClose").click()
    pg.wait_for_timeout(300)
    check("즐겨찾기 칩 표시", pg.locator(".fav-chip").count() == 1, pg.locator(".fav-chip").count())

    # ── 9-2. 오답만 다시 풀기 (전부 정답) ──
    data = read_state(pg)
    pg.locator("#wrongQuizBtn").click()
    pg.wait_for_timeout(250)
    n_wrong_quiz = int(pg.locator("#quizTotal").inner_text())
    check("오답 시험 문항 = 오답 수", n_wrong_quiz == wrong_rows, (n_wrong_quiz, wrong_rows))
    pg.screenshot(path=str(OUT / "12_wrong_quiz.png"))
    for i in range(n_wrong_quiz):
        answer_correctly(pg, data)
        pg.locator("#nextBtn").click()
        pg.wait_for_timeout(200)
    check("오답 재시험 100점", pg.locator("#resultScore").inner_text() == str(n_wrong_quiz), pg.locator("#resultScore").inner_text())
    check("만점 메시지", "전부 맞혔어요" in pg.locator("#resultMsg").inner_text())
    pg.screenshot(path=str(OUT / "13_retry_perfect.png"), full_page=True)
    pg.locator("#resultHome").click()
    pg.wait_for_timeout(300)
    check("학습표로 복귀", pg.locator("#cardGrid").is_visible())
    pg.locator("#tabNotes").click()
    pg.wait_for_timeout(200)
    check("오답노트 비워짐", pg.locator(".note-row").count() == 0 and pg.locator("#statWrong").inner_text() == "0", pg.locator("#statWrong").inner_text())
    check("즐겨찾기는 유지", pg.locator(".fav-chip").count() == 1)

    # ── 10. 새로고침 후 기록 유지 ──
    pg.reload()
    pg.wait_for_timeout(350)
    check("새로고침 후 진도 유지", pg.locator("#topProgress .tp-num").inner_text() == "1", pg.locator("#topProgress .tp-num").inner_text())
    check("새로고침 후 완료 카드", "is-done" in pg.locator('.card[data-ch="校"]').get_attribute("class"))
    check("새로고침 후 오답 0 유지", pg.locator("#statWrong").inner_text() == "0", pg.locator("#statWrong").inner_text())

    # ── 11. 50자 시험 + 중간 뒤로가기 ──
    pg.locator("#tabQuiz").click()
    pg.locator('.seg-btn[data-count="50"]').click()
    pg.locator("#startQuiz").click()
    pg.wait_for_timeout(250)
    check("50문제 총 문항", pg.locator("#quizTotal").inner_text() == "50", pg.locator("#quizTotal").inner_text())
    for _ in range(3):
        pg.locator(".opt").first.click()
        pg.wait_for_timeout(90)
        pg.locator("#nextBtn").click()
        pg.wait_for_timeout(150)
    check("4번 문제 진행", pg.locator("#quizIndex").inner_text() == "4", pg.locator("#quizIndex").inner_text())
    pg.go_back()
    pg.wait_for_timeout(300)
    check("퀴즈 중 뒤로가기 → 설정, 앱 종료 아님", pg.locator("#quizScreen").is_hidden() and pg.locator("#startQuiz").is_visible())

    # ── 12. 다크 모드 ──
    ctx2 = b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=2, color_scheme="dark", locale="ko-KR")
    pg2 = ctx2.new_page()
    pg2.goto(URL)
    pg2.wait_for_timeout(300)
    pg2.locator('.card[data-ch="學"]').click()
    pg2.wait_for_timeout(250)
    pg2.screenshot(path=str(OUT / "10_dark_detail.png"))
    check("다크 모드 렌더", pg2.locator("#sheet").is_visible())
    pg2.close()

    # ── 13. 좁은 화면(360px) ──
    ctx3 = b.new_context(viewport={"width": 360, "height": 800}, device_scale_factor=2, locale="ko-KR")
    pg3 = ctx3.new_page()
    pg3.goto(URL)
    pg3.wait_for_timeout(300)
    overflow = pg3.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
    check("360px 가로 넘침 없음", overflow <= 1, overflow)
    pg3.screenshot(path=str(OUT / "11_360.png"), full_page=True)
    pg3.close()

    check("JS 오류 없음", len(errors) == 0, errors[:4])

    # ── 14. 진도 초기화 ──
    pg.locator("#tabNotes").click()
    pg.wait_for_timeout(150)
    pg.once("dialog", lambda d: d.accept())
    pg.locator("#resetProgress").click()
    pg.wait_for_timeout(300)
    check("초기화 후 오답 0", pg.locator("#statWrong").inner_text() == "0")
    check("초기화 후 즐겨찾기 0", pg.locator("#statFav").inner_text() == "0")
    check("초기화 후 학습 완료 0", pg.locator("#statDone").inner_text() == "0")

    b.close()

srv.shutdown()
print("\n==== " + ("전체 통과" if not fails else f"실패 {len(fails)}건: {fails}") + " ====")
raise SystemExit(1 if fails else 0)
