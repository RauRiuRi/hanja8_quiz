/* 8급 한자 — 화면/상태/기록 처리 */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var STORE_KEY = "hanja8.progress.v1";
  var CHAR_MAP = {};
  HANJA.forEach(function (h) { CHAR_MAP[h.ch] = h; });
  var CAT_LABEL = {};
  CATEGORIES.forEach(function (c) { CAT_LABEL[c.key] = c.label; });

  /* ───────── 저장 ───────── */
  function blankState() {
    return {
      done: [],
      fav: [],
      wrong: {},
      lastResult: null,
      settings: { hideHun: false, count: 10, mode: "easy" }
    };
  }

  function loadState() {
    var s = blankState();
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return s;
      var p = JSON.parse(raw);
      if (Array.isArray(p.done)) s.done = p.done.filter(function (c) { return CHAR_MAP[c]; });
      if (Array.isArray(p.fav)) s.fav = p.fav.filter(function (c) { return CHAR_MAP[c]; });
      if (p.wrong && typeof p.wrong === "object") {
        Object.keys(p.wrong).forEach(function (c) {
          if (!CHAR_MAP[c]) return;
          var rec = p.wrong[c] || {};
          s.wrong[c] = { n: Math.max(1, parseInt(rec.n, 10) || 1), last: rec.last || 0 };
        });
      }
      if (p.lastResult && typeof p.lastResult === "object") s.lastResult = p.lastResult;
      if (p.settings) {
        s.settings.hideHun = !!p.settings.hideHun;
        s.settings.count = [10, 20, 50].indexOf(p.settings.count) >= 0 ? p.settings.count : 10;
        s.settings.mode = p.settings.mode === "hard" ? "hard" : "easy";
      }
    } catch (e) { /* 저장값이 깨졌으면 새로 시작 */ }
    return s;
  }

  var state = loadState();

  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  /* ───────── 화면 상태 ───────── */
  var currentTab = "learn";
  var activeFilter = "all";
  var viewStack = [];
  var quiz = null;            // { questions, index, answers, retryWrong, count }
  var answered = false;
  var chosen = null;

  /* ───────── 공통 UI ───────── */
  var toastEl = $("#toast");
  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("is-hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.add("is-hidden"); }, 1800);
  }

  function catLabel(h) {
    return CAT_LABEL[h.cat] || "";
  }

  /* ───────── 탭 ───────── */
  function setTab(name) {
    currentTab = name;
    $$(".tab").forEach(function (b) {
      var on = b.dataset.tab === name;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    $$(".view").forEach(function (v) { v.classList.add("is-hidden"); });
    var map = { learn: "#viewLearn", quiz: "#viewQuiz", notes: "#viewNotes" };
    $(map[name]).classList.remove("is-hidden");
    if (name === "learn") renderGrid();
    if (name === "quiz") renderSetup();
    if (name === "notes") renderNotes();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  $$(".tab").forEach(function (b) {
    b.addEventListener("click", function () { setTab(b.dataset.tab); });
  });

  /* ───────── 진행 현황 ───────── */
  function updateStats() {
    var done = state.done.length;
    var wrongN = Object.keys(state.wrong).length;
    $("#topProgress").innerHTML = '<span class="tp-num">' + done + '</span><span class="tp-den">/50</span>';
    $("#doneCount").textContent = done;
    $("#favCount").textContent = "즐겨찾기 " + state.fav.length;
    $("#statWrong").textContent = wrongN;
    $("#statDone").textContent = done;
    $("#statFav").textContent = state.fav.length;
    var pct = Math.round(done / 50 * 100);
    $("#learnBar").setAttribute("aria-valuenow", String(done));
    $("#learnBar").firstElementChild.style.width = pct + "%";
  }

  /* ───────── 학습표 ───────── */
  function renderFilters() {
    var wrap = $("#filterChips");
    wrap.innerHTML = "";
    CATEGORIES.forEach(function (c) {
      var n = c.key === "all" ? HANJA.length : HANJA.filter(function (h) { return h.cat === c.key; }).length;
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (activeFilter === c.key ? " is-active" : "");
      b.dataset.filter = c.key;
      b.setAttribute("aria-pressed", activeFilter === c.key ? "true" : "false");
      b.innerHTML = c.label + '<span class="n">' + n + '</span>';
      b.addEventListener("click", function () {
        activeFilter = c.key;
        renderFilters();
        renderGrid();
      });
      wrap.appendChild(b);
    });
  }

  function renderGrid() {
    var grid = $("#cardGrid");
    grid.innerHTML = "";
    var list = HANJA.filter(function (h) { return activeFilter === "all" || h.cat === activeFilter; });
    var hide = state.settings.hideHun;

    list.forEach(function (h) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "card" + (state.done.indexOf(h.ch) >= 0 ? " is-done" : "");
      b.dataset.ch = h.ch;
      b.setAttribute("aria-label", h.ch + " " + h.hun + " — 자세히 보기");

      var html = "";
      if (state.done.indexOf(h.ch) >= 0) html += '<span class="card-check" aria-hidden="true">✓</span>';
      if (state.fav.indexOf(h.ch) >= 0) html += '<span class="card-dot fav" aria-hidden="true"></span>';
      else if (state.wrong[h.ch]) html += '<span class="card-dot wrong" aria-hidden="true"></span>';
      html += '<span class="card-ch">' + h.ch + "</span>";
      var shortHun = h.hun.split(" / ")[0];
      html += '<span class="card-hun' + (hide ? " hidden-hun" : "") + '">' + (hide ? "??" : shortHun) + "</span>";
      b.innerHTML = html;

      b.addEventListener("click", function () { openDetail(h.ch); });
      grid.appendChild(b);
    });

    var label = activeFilter === "all" ? "50자 전체" : (CAT_LABEL[activeFilter] + " " + list.length + "자");
    if (hide) label += " · 훈음 가림";
    $("#gridCount").textContent = label;
    updateStats();
  }

  $("#hideToggle").addEventListener("click", function () {
    state.settings.hideHun = !state.settings.hideHun;
    saveState();
    this.setAttribute("aria-checked", state.settings.hideHun ? "true" : "false");
    renderGrid();
    toast(state.settings.hideHun ? "훈음을 가렸어요" : "훈음을 보여줘요");
  });

  /* ───────── 상세 시트 ───────── */
  var sheet = $("#sheet");
  var backdrop = $("#backdrop");
  var sheetOpen = false;

  function openDetail(ch) {
    if (!CHAR_MAP[ch]) return;
    pushView({ type: "detail", ch: ch });
  }

  function renderSheet(ch) {
    var h = CHAR_MAP[ch];
    $("#sheetHanja").textContent = h.ch;
    $("#sheetHun").textContent = h.hun;
    $("#sheetTags").innerHTML =
      '<span class="tag">부수 <b>' + h.radical + "</b> " + h.radicalHun + " " + h.radicalStrokes + "획</span>" +
      '<span class="tag">총 <b>' + h.strokes + "획</b></span>" +
      '<span class="tag">' + catLabel(h) + "</span>";

    var note = $("#sheetNote");
    if (h.note) { note.textContent = h.note; note.classList.remove("is-hidden"); }
    else note.classList.add("is-hidden");

    $("#sheetWords").innerHTML = h.words.map(function (w) {
      return '<div class="word-row"><span class="word-hanja">' + w[0] + '</span><span class="word-read">' + w[1] + "</span></div>";
    }).join("");

    var isDone = state.done.indexOf(ch) >= 0;
    var btnDone = $("#btnDone");
    btnDone.textContent = isDone ? "학습 완료 ✓" : "학습 완료";
    btnDone.classList.toggle("is-on", isDone);
    btnDone.setAttribute("aria-pressed", isDone ? "true" : "false");

    var isFav = state.fav.indexOf(ch) >= 0;
    var btnFav = $("#btnFav");
    btnFav.textContent = isFav ? "★ 즐겨찾기됨" : "★ 즐겨찾기";
    btnFav.classList.toggle("is-fav", isFav);
    btnFav.setAttribute("aria-pressed", isFav ? "true" : "false");
  }

  $("#btnDone").addEventListener("click", function () {
    var ch = topDetail();
    if (!ch) return;
    var i = state.done.indexOf(ch);
    if (i >= 0) { state.done.splice(i, 1); toast("학습 완료를 해제했어요"); }
    else { state.done.push(ch); toast("학습 완료로 표시했어요"); }
    saveState();
    renderSheet(ch);
    refreshList();
  });

  $("#btnFav").addEventListener("click", function () {
    var ch = topDetail();
    if (!ch) return;
    var i = state.fav.indexOf(ch);
    if (i >= 0) { state.fav.splice(i, 1); toast("즐겨찾기에서 뺐습니다"); }
    else { state.fav.push(ch); toast("즐겨찾기에 담았습니다"); }
    saveState();
    renderSheet(ch);
    refreshList();
  });

  function refreshList() {
    if (currentTab === "learn") renderGrid();
    else if (currentTab === "notes") renderNotes();
    else updateStats();
  }

  function topDetail() {
    for (var i = viewStack.length - 1; i >= 0; i--) {
      if (viewStack[i].type === "detail") return viewStack[i].ch;
    }
    return null;
  }

  $("#sheetClose").addEventListener("click", closeTop);
  backdrop.addEventListener("click", closeTop);

  /* ───────── 히스토리(안드로이드 뒤로가기) ───────── */
  function pushView(v) {
    viewStack.push(v);
    try { history.pushState({ depth: viewStack.length }, ""); } catch (e) {}
    renderStack();
  }

  function closeTop() {
    if (viewStack.length) {
      try { history.back(); return; } catch (e) {}
    }
    viewStack.pop();
    renderStack();
  }

  function popAll() {
    if (!viewStack.length) return;
    try { history.go(-viewStack.length); return; } catch (e) {}
    viewStack.length = 0;
    renderStack();
  }

  window.addEventListener("popstate", function (e) {
    var depth = (e.state && typeof e.state.depth === "number") ? e.state.depth : 0;
    if (depth < viewStack.length) viewStack.length = depth;
    else viewStack.length = 0;
    renderStack();
  });

  try { history.replaceState({ depth: 0 }, ""); } catch (e) {}

  function renderStack() {
    var detailCh = topDetail();
    if (detailCh) {
      renderSheet(detailCh);
      sheet.classList.remove("is-hidden");
      backdrop.classList.remove("is-hidden");
      if (!sheetOpen) {
        sheetOpen = true;
        setTimeout(function () { $("#sheetClose").focus({ preventScroll: true }); }, 30);
      }
    } else {
      sheet.classList.add("is-hidden");
      backdrop.classList.add("is-hidden");
      if (sheetOpen) refreshList();
      sheetOpen = false;
    }

    var layer = null;
    for (var i = viewStack.length - 1; i >= 0; i--) {
      if (viewStack[i].type === "quiz" || viewStack[i].type === "result") { layer = viewStack[i]; break; }
    }

    var screen = $("#quizScreen");
    if (layer) {
      screen.classList.remove("is-hidden");
      if (layer.type === "quiz") {
        $("#quizPlay").classList.remove("is-hidden");
        $("#quizResult").classList.add("is-hidden");
      } else {
        $("#quizPlay").classList.add("is-hidden");
        $("#quizResult").classList.remove("is-hidden");
        renderResult();
      }
    } else {
      screen.classList.add("is-hidden");
      if (currentTab === "quiz") renderSetup();
    }
  }

  /* ───────── 모의시험 설정 ───────── */
  var MODE_INFO = {
    easy: {
      sub: "윤우 맞춤 쉬움 모드 — 한자와 뜻·소리, 짧은 한자어, 쉬운 문장으로 풀어요.",
      types: [
        "<b>①</b> 한자를 보고 뜻·소리 고르기",
        "<b>②</b> 뜻·소리를 보고 한자 고르기",
        "<b>③</b> 두 글자 한자어 읽기 (예: 土山 → 토산)",
        "<b>④</b> 쉬운 문장 속 [ ]에 맞는 한자 고르기"
      ],
      start: "문제 풀기 시작",
      desc: "빈칸(□) 문제 없이, 뜻·소리와 짧은 한자어·쉬운 문장만 나와요."
    },
    hard: {
      sub: "8급 실전 연습 — 한자·훈음·단어·빈칸 문제를 섞어서 풀어요.",
      types: [
        "<b>①</b> 한자를 보고 훈·음 고르기",
        "<b>②</b> 훈·음을 보고 한자 고르기",
        "<b>③</b> 대표 단어의 독음 맞히기",
        "<b>④</b> 단어 빈칸(□)에 들어갈 한자 고르기"
      ],
      start: "시험 시작",
      desc: "빈칸(□) 문제까지 나오는 8급 실전 연습이에요."
    }
  };

  function renderSetup() {
    var count = state.settings.count;
    $$(".seg-btn[data-count]").forEach(function (b) {
      var on = Number(b.dataset.count) === count;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });

    var mode = state.settings.mode === "hard" ? "hard" : "easy";
    $$(".seg-btn[data-mode]").forEach(function (b) {
      var on = b.dataset.mode === mode;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var info = MODE_INFO[mode];
    $("#viewQuizSub").textContent = info.sub;
    $("#typeList").innerHTML = info.types.map(function (t) { return "<li>" + t + "</li>"; }).join("");
    $("#modeDesc").textContent = info.desc;
    $("#startQuiz").textContent = info.start;

    var wrongN = Object.keys(state.wrong).length;
    var wb = $("#startWrongQuiz");
    if (wrongN > 0) {
      wb.hidden = false;
      wb.textContent = "오답 " + wrongN + "자만 다시 풀기";
    } else {
      wb.hidden = true;
    }

    var lr = state.lastResult;
    var box = $("#lastResult");
    if (lr && typeof lr.score === "number") {
      box.hidden = false;
      var pct = Math.round(lr.score / lr.total * 100);
      var d = new Date(lr.at || Date.now());
      box.innerHTML = "지난 시험 <strong>" + lr.score + " / " + lr.total + "</strong> · 정답률 " + pct + "%" +
        '<span class="muted"> · ' + (d.getMonth() + 1) + "월 " + d.getDate() + "일</span>";
    } else {
      box.hidden = true;
    }
  }

  $$(".seg-btn[data-count]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.settings.count = Number(b.dataset.count);
      saveState();
      renderSetup();
    });
  });

  $$(".seg-btn[data-mode]").forEach(function (b) {
    b.addEventListener("click", function () {
      var next = b.dataset.mode === "hard" ? "hard" : "easy";
      if (state.settings.mode === next) return;
      state.settings.mode = next;
      saveState();
      renderSetup();
      toast(next === "hard" ? "시험 연습 모드로 바꿨어요 (빈칸 문제 포함)" : "쉬움 모드로 바꿨어요");
    });
  });

  $("#startQuiz").addEventListener("click", function () {
    startQuiz(state.settings.count, null, false);
  });

  $("#startWrongQuiz").addEventListener("click", function () {
    startWrongQuiz();
  });

  function startWrongQuiz() {
    var pool = Object.keys(state.wrong).map(function (c) { return CHAR_MAP[c]; }).filter(Boolean);
    if (!pool.length) { toast("아직 오답이 없어요"); return; }
    startQuiz(Math.min(50, pool.length), pool, true);
  }

  /* ───────── 퀴즈 진행 ───────── */
  function startQuiz(count, pool, retryWrong) {
    quiz = {
      questions: buildQuiz({ count: count, pool: pool || undefined, mode: state.settings.mode }),
      index: 0,
      answers: [],
      retryWrong: !!retryWrong,
      count: count
    };
    answered = false;
    chosen = null;
    pushView({ type: "quiz" });
    renderQuestion();
  }

  function currentQ() {
    return quiz && quiz.questions[quiz.index];
  }

  function renderQuestion() {
    var q = currentQ();
    if (!q) return;
    answered = false;
    chosen = null;

    $("#qPrompt").textContent = q.prompt;
    var disp = $("#qDisplay");
    disp.innerHTML = "";

    if (q.displayKind === "hanja") {
      var e1 = document.createElement("div");
      e1.className = "big-hanja";
      e1.textContent = q.display;
      disp.appendChild(e1);
    } else if (q.displayKind === "hun") {
      var e2 = document.createElement("div");
      e2.className = "big-hun";
      e2.textContent = q.display;
      disp.appendChild(e2);
    } else if (q.displayKind === "sentence") {
      var e5 = document.createElement("div");
      e5.className = "big-sent";
      q.display.split(/(\[[^\]]*\])/).forEach(function (part) {
        if (!part) return;
        if (part.charAt(0) === "[") {
          var slot = document.createElement("span");
          slot.className = "slot";
          slot.textContent = part.slice(1, -1);
          e5.appendChild(slot);
        } else {
          e5.appendChild(document.createTextNode(part));
        }
      });
      disp.appendChild(e5);
    } else if (q.displayKind === "blank") {
      var e3 = document.createElement("div");
      e3.className = "big-word";
      q.display.split("").forEach(function (c) {
        var s = document.createElement("span");
        if (c === "□") s.className = "blank";
        s.textContent = c;
        e3.appendChild(s);
      });
      disp.appendChild(e3);
    } else {
      var e4 = document.createElement("div");
      e4.className = "big-word";
      e4.textContent = q.display;
      disp.appendChild(e4);
    }

    var opts = $("#qOptions");
    opts.innerHTML = "";
    var marks = ["①", "②", "③", "④"];
    q.options.forEach(function (opt, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "opt";
      b.dataset.value = opt;
      var isHanja = q.kind === "hanja" || q.kind === "blank" || q.kind === "sentence";
      b.innerHTML = '<span class="mark" aria-hidden="true">' + marks[i] + "</span>" +
        '<span class="opt-text' + (isHanja ? " hanja-opt" : "") + '">' + opt + "</span>";
      b.addEventListener("click", function () { chooseOption(i); });
      opts.appendChild(b);
    });

    $("#qFeedback").classList.add("is-hidden");
    $("#qFeedback").innerHTML = "";

    $("#quizIndex").textContent = String(quiz.index + 1);
    $("#quizTotal").textContent = String(quiz.questions.length);
    var bar = $("#quizBar");
    bar.setAttribute("aria-valuemax", String(quiz.questions.length));
    bar.setAttribute("aria-valuenow", String(quiz.index + 1));
    bar.firstElementChild.style.width = Math.round((quiz.index + 1) / quiz.questions.length * 100) + "%";
    $("#quizLiveScore").textContent = quiz.answers.filter(function (a) { return a.correct; }).length + "점";
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function chooseOption(i) {
    if (answered) return;
    var q = currentQ();
    if (!q) return;
    answered = true;
    chosen = q.options[i];
    var ok = chosen === q.answer;

    quiz.answers.push({ ch: q.ch, correct: ok, kind: q.kind });
    if (!ok) {
      var rec = state.wrong[q.ch] || { n: 0, last: 0 };
      rec.n += 1;
      rec.last = Date.now();
      state.wrong[q.ch] = rec;
    } else if (quiz.retryWrong) {
      delete state.wrong[q.ch];
    }
    saveState();

    $$(".opt", $("#qOptions")).forEach(function (b) {
      b.disabled = true;
      if (b.dataset.value === q.answer) b.classList.add("is-correct");
      else if (b.dataset.value === chosen) b.classList.add("is-wrong");
      else b.classList.add("is-dim");
    });

    var fb = $("#qFeedback");
    fb.className = "feedback" + (ok ? "" : " bad");
    var words = q.words.slice(0, 2).map(function (w) { return w[0] + " " + w[1]; }).join(" · ");
    var html = '<div class="fb-head">' + (ok ? "정답이에요!" : "아쉬워요, 오답이에요") + "</div>";
    if (!ok) html += '<div class="fb-answer">정답은 <b>' + q.ch + "</b> — " + q.hun + "</div>";
    html += '<div class="fb-meta">부수 ' + q.radical + "(" + q.radicalHun + ") " + q.radicalStrokes + "획 · 총 " + q.strokes + "획<br>" + words + "</div>";
    if (q.note) html += '<div class="fb-note">' + q.note + "</div>";

    var last = quiz.index >= quiz.questions.length - 1;
    html += '<button class="btn btn-primary fb-next" type="button" id="nextBtn">' + (last ? "결과 보기" : "다음 문제") + "</button>";
    fb.innerHTML = html;
    fb.classList.remove("is-hidden");

    $("#quizLiveScore").textContent = quiz.answers.filter(function (a) { return a.correct; }).length + "점";
    $("#nextBtn").addEventListener("click", nextQuestion);
    $("#nextBtn").focus({ preventScroll: true });
    updateStats();
  }

  function nextQuestion() {
    if (!quiz) return;
    if (quiz.index >= quiz.questions.length - 1) { finishQuiz(); return; }
    quiz.index += 1;
    renderQuestion();
  }

  function finishQuiz() {
    var total = quiz.questions.length;
    var score = quiz.answers.filter(function (a) { return a.correct; }).length;
    state.lastResult = { score: score, total: total, at: Date.now() };
    saveState();

    for (var i = viewStack.length - 1; i >= 0; i--) {
      if (viewStack[i].type === "quiz") { viewStack[i] = { type: "result" }; break; }
    }
    renderStack();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function renderResult() {
    if (!quiz) return;
    var total = quiz.questions.length;
    var score = quiz.answers.filter(function (a) { return a.correct; }).length;
    var pct = total ? Math.round(score / total * 100) : 0;

    $("#resultScore").textContent = String(score);
    $("#resultTotal").textContent = String(total);
    $("#resultBar").style.width = pct + "%";

    var msg;
    if (pct === 100) msg = "전부 맞혔어요. 8급은 이미 내 것!";
    else if (pct >= 80) msg = "아주 좋아요. 틀린 한자만 다시 보면 완벽해요.";
    else if (pct >= 60) msg = "잘하고 있어요. 오답노트로 한 번 더 다져 봐요.";
    else msg = "괜찮아요. 틀린 한자부터 하나씩 익혀 봐요.";
    $("#resultMsg").textContent = msg;

    var wrongs = [];
    var seen = {};
    quiz.answers.forEach(function (a) {
      if (!a.correct && !seen[a.ch]) {
        seen[a.ch] = true;
        wrongs.push(a.ch);
      }
    });

    var wrap = $("#resultWrong");
    if (!wrongs.length) {
      wrap.innerHTML = '<p class="empty" style="width:100%">틀린 문제가 없어요. 🎉</p>';
    } else {
      wrap.innerHTML = '<p class="empty" style="width:100%;margin-bottom:4px">틀린 한자 ' + wrongs.length + "자 · 누르면 자세히 볼 수 있어요</p>" +
        wrongs.map(function (ch) {
          var h = CHAR_MAP[ch];
          return '<button class="rw-chip" type="button" data-ch="' + ch + '"><span class="c">' + ch + "</span>" + h.hun + "</button>";
        }).join("");
      $$(".rw-chip", wrap).forEach(function (b) {
        b.addEventListener("click", function () { openDetail(b.dataset.ch); });
      });
    }

    $("#retryWrong").classList.toggle("is-hidden", !wrongs.length);
  }

  $("#quizExit").addEventListener("click", function () {
    closeTop();
  });

  function restartWithCount(pool, retryWrong) {
    // 현재 결과 화면 위에 새 시험을 쌓지 않고, 결과를 새 퀴즈로 바꾼다.
    var count = pool ? Math.min(50, pool.length) : state.settings.count;
    quiz = {
      questions: buildQuiz({ count: count, pool: pool || undefined, mode: state.settings.mode }),
      index: 0,
      answers: [],
      retryWrong: !!retryWrong,
      count: count
    };
    for (var i = viewStack.length - 1; i >= 0; i--) {
      if (viewStack[i].type === "result") { viewStack[i] = { type: "quiz" }; break; }
      if (viewStack[i].type === "quiz") break;
    }
    renderStack();
    renderQuestion();
  }

  $("#retryWrong").addEventListener("click", function () {
    if (!quiz) return;
    var seen = {};
    var pool = [];
    quiz.answers.forEach(function (a) {
      if (!a.correct && !seen[a.ch]) { seen[a.ch] = true; pool.push(CHAR_MAP[a.ch]); }
    });
    if (!pool.length) { toast("틀린 문제가 없어요"); return; }
    restartWithCount(pool, true);
  });

  $("#retryNew").addEventListener("click", function () {
    restartWithCount(null, false);
  });

  $("#resultHome").addEventListener("click", function () {
    popAll();
    setTab("learn");
  });

  /* ───────── 오답노트 ───────── */
  function renderNotes() {
    var wrongKeys = Object.keys(state.wrong);
    var list = $("#wrongList");
    list.innerHTML = "";
    wrongKeys.sort(function (a, b) {
      var wa = state.wrong[a], wb = state.wrong[b];
      if (wb.n !== wa.n) return wb.n - wa.n;
      return (wb.last || 0) - (wa.last || 0);
    }).forEach(function (ch) {
      var h = CHAR_MAP[ch];
      var rec = state.wrong[ch];
      var b = document.createElement("button");
      b.type = "button";
      b.className = "note-row";
      b.innerHTML =
        '<span class="nr-ch">' + h.ch + "</span>" +
        '<span class="nr-main"><span class="nr-hun">' + h.hun + "</span>" +
        '<span class="nr-sub">' + h.words[0][0] + " " + h.words[0][1] + " · " + catLabel(h) + "</span></span>" +
        '<span class="nr-count">' + rec.n + "회</span>";
      b.addEventListener("click", function () { openDetail(ch); });
      list.appendChild(b);
    });

    $("#wrongEmpty").classList.toggle("is-hidden", wrongKeys.length > 0);
    $("#wrongQuizBtn").disabled = wrongKeys.length === 0;

    var favWrap = $("#favList");
    favWrap.innerHTML = "";
    state.fav.forEach(function (ch) {
      var h = CHAR_MAP[ch];
      var b = document.createElement("button");
      b.type = "button";
      b.className = "fav-chip";
      b.innerHTML = '<span class="fc-ch">' + h.ch + '</span><span class="fc-hun">' + h.hun + "</span>";
      b.addEventListener("click", function () { openDetail(ch); });
      favWrap.appendChild(b);
    });
    $("#favEmpty").classList.toggle("is-hidden", state.fav.length > 0);

    updateStats();
  }

  $("#wrongQuizBtn").addEventListener("click", startWrongQuiz);

  $("#resetProgress").addEventListener("click", function () {
    var ok = window.confirm("학습 완료·즐겨찾기·오답 기록을 모두 지울까요?\n이 기기의 기록만 지워지며 되돌릴 수 없어요.");
    if (!ok) return;
    state = blankState();
    saveState();
    renderNotes();
    renderGrid();
    toast("진도를 초기화했어요");
  });

  /* ───────── 키보드 보조 ───────── */
  document.addEventListener("keydown", function (e) {
    if (!quiz || $("#quizScreen").classList.contains("is-hidden")) return;
    if (e.key >= "1" && e.key <= "4" && !answered) {
      var q = currentQ();
      if (!q) return;
      var i = Number(e.key) - 1;
      if (i < q.options.length) chooseOption(i);
    } else if ((e.key === "Enter" || e.key === " ") && answered) {
      var nb = $("#nextBtn");
      if (nb) { e.preventDefault(); nb.click(); }
    } else if (e.key === "Escape") {
      closeTop();
    }
  });

  /* ───────── 시작 ───────── */
  renderFilters();
  $("#hideToggle").setAttribute("aria-checked", state.settings.hideHun ? "true" : "false");
  renderGrid();
  renderSetup();
  renderNotes();
  renderStack();

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(function () {});
    });
  }
})();
