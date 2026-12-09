#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""쉬움 모드 화면 캡처 (로컬)"""
import functools
import http.server
import socketserver
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT.parent / "hanja8_quiz_screens"
OUT.mkdir(parents=True, exist_ok=True)

Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True


srv = Server(("127.0.0.1", 8793), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:8793/index.html"

with sync_playwright() as p:
    exe = "/workspace/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell"
    b = p.chromium.launch(executable_path=exe, args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=2, locale="ko-KR")

    def inject_hook(route):
        resp = route.fetch()
        body = resp.text().replace("var quiz = null;", "var quiz = null; window.__getQuiz = function () { return quiz; };", 1)
        route.fulfill(response=resp, body=body)

    ctx.route("**/app.js*", inject_hook)
    pg = ctx.new_page()
    pg.goto(URL)
    pg.wait_for_timeout(300)
    pg.locator("#tabQuiz").click()
    pg.wait_for_timeout(250)
    pg.screenshot(path=str(OUT / "20_easy_setup.png"), full_page=True)

    # 쉬움 모드로 문장 문제가 나올 때까지 진행
    for run in range(6):
        pg.locator("#startQuiz").click()
        pg.wait_for_timeout(250)
        for i in range(10):
            kind = pg.evaluate("() => { var z = window.__getQuiz(); var q = z.questions[z.index]; return q.kind; }")
            if kind == "sentence" and run == 0:
                pg.screenshot(path=str(OUT / "21_easy_sentence.png"))
                pg.locator(".opt").first.click()
                pg.wait_for_timeout(180)
                pg.screenshot(path=str(OUT / "21b_easy_sentence_feedback.png"))
                pg.locator("#nextBtn").click()
                pg.wait_for_timeout(150)
                break
            if kind == "read" and run == 1:
                pg.screenshot(path=str(OUT / "22_easy_read.png"))
                break
            pg.locator(".opt").first.click()
            pg.wait_for_timeout(80)
            pg.locator("#nextBtn").click()
            pg.wait_for_timeout(120)
        pg.go_back()
        pg.wait_for_timeout(250)

    # 시험 연습 모드 화면
    pg.locator('.seg-btn[data-mode="hard"]').click()
    pg.wait_for_timeout(250)
    pg.screenshot(path=str(OUT / "23_hard_setup.png"), full_page=True)
    pg.locator("#startQuiz").click()
    pg.wait_for_timeout(250)
    for i in range(8):
        kind = pg.evaluate("() => { var z = window.__getQuiz(); var q = z.questions[z.index]; return q.kind; }")
        if kind == "blank":
            pg.screenshot(path=str(OUT / "24_hard_blank.png"))
            break
        pg.locator(".opt").first.click()
        pg.wait_for_timeout(80)
        pg.locator("#nextBtn").click()
        pg.wait_for_timeout(120)

    b.close()

srv.shutdown()
print("done", OUT)
