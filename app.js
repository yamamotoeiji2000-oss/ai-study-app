(function () {
  "use strict";

  const WRONG_KEY = "aiStudyApp.wrongIds.v1";
  const $ = (sel) => document.querySelector(sel);

  let wrongIds = loadWrongIds();
  let deck = [];        // 今回出題する問題
  let index = 0;        // 現在の問題番号
  let score = 0;        // 正解数
  let missed = [];      // 今回間違えた問題
  let answered = false; // 回答済みかどうか
  let currentOrder = []; // 現在の問題で表示している選択肢の並び（元のインデックス）

  // ---------- 保存 ----------
  function loadWrongIds() {
    try {
      return JSON.parse(localStorage.getItem(WRONG_KEY)) || [];
    } catch (e) {
      return [];
    }
  }
  function saveWrongIds() {
    localStorage.setItem(WRONG_KEY, JSON.stringify(wrongIds));
  }

  // ---------- 画面切り替え ----------
  function show(screenId) {
    ["home", "quiz", "result"].forEach((id) => {
      $("#" + id).classList.toggle("hidden", id !== screenId);
    });
    window.scrollTo(0, 0);
  }

  // ---------- ホーム ----------
  function initHome() {
    const categories = [...new Set(QUESTIONS.map((q) => q.category))];
    const sel = $("#category");
    sel.innerHTML = "";
    const all = document.createElement("option");
    all.value = "";
    all.textContent = `すべての分野（${QUESTIONS.length}問）`;
    sel.appendChild(all);
    categories.forEach((c) => {
      const count = QUESTIONS.filter((q) => q.category === c).length;
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = `${c}（${count}問）`;
      sel.appendChild(opt);
    });
    renderHomeInfo();
  }

  function renderHomeInfo() {
    const valid = wrongIds.filter((id) => QUESTIONS.some((q) => q.id === id));
    $("#wrongInfo").textContent =
      valid.length > 0
        ? `苦手問題：${valid.length}問`
        : "苦手問題はまだありません。";
    $("#review").disabled = valid.length === 0;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function startQuiz(pool) {
    if (pool.length === 0) return;
    const limit = parseInt($("#count").value, 10);
    deck = limit > 0 ? shuffle(pool).slice(0, limit) : shuffle(pool);
    index = 0;
    score = 0;
    missed = [];
    show("quiz");
    renderQuestion();
  }

  // ---------- クイズ ----------
  function renderQuestion() {
    answered = false;
    const q = deck[index];
    $("#progressText").textContent = `第 ${index + 1} 問 / 全 ${deck.length} 問`;
    $("#progressBar").style.width = `${(index / deck.length) * 100}%`;
    $("#qCategory").textContent = q.category;
    $("#qText").textContent = q.q;

    // 選択肢の表示順をランダムにする（正解が常にAになるのを防ぐ）
    currentOrder = shuffle(q.choices.map((_, i) => i));

    const box = $("#choices");
    box.innerHTML = "";
    currentOrder.forEach((originalIndex, i) => {
      const btn = document.createElement("button");
      btn.className = "choice";
      btn.textContent = `${String.fromCharCode(65 + i)}. ${q.choices[originalIndex]}`;
      btn.addEventListener("click", () => answer(i));
      box.appendChild(btn);
    });

    $("#feedback").classList.add("hidden");
    $("#next").classList.add("hidden");
    $("#next").textContent = index + 1 < deck.length ? "次へ" : "結果を見る";
  }

  function answer(choiceIndex) {
    if (answered) return;
    answered = true;

    const q = deck[index];
    // 表示上の正解位置（シャッフル後）
    const correctPos = currentOrder.indexOf(q.answer);
    const buttons = document.querySelectorAll("#choices .choice");
    buttons.forEach((b, i) => {
      b.disabled = true;
      if (i === correctPos) b.classList.add("correct");
      else if (i === choiceIndex) b.classList.add("wrong");
    });

    const isCorrect = choiceIndex === correctPos;
    if (isCorrect) {
      score++;
      wrongIds = wrongIds.filter((id) => id !== q.id);
    } else {
      missed.push(q);
      if (!wrongIds.includes(q.id)) wrongIds.push(q.id);
    }
    saveWrongIds();

    const fb = $("#feedback");
    fb.classList.remove("hidden", "ok", "ng");
    fb.classList.add(isCorrect ? "ok" : "ng");
    fb.textContent =
      (isCorrect ? "正解！" : `不正解。正解は「${q.choices[q.answer]}」です。`) +
      "\n\n【解説】\n" + q.explain;

    $("#next").classList.remove("hidden");
  }

  function nextQuestion() {
    if (index + 1 < deck.length) {
      index++;
      renderQuestion();
    } else {
      showResult();
    }
  }

  // ---------- 結果 ----------
  function showResult() {
    const total = deck.length;
    const rate = total ? Math.round((score / total) * 100) : 0;
    $("#scoreText").textContent = `${score} / ${total} 問正解（${rate}%）`;
    $("#scoreDetail").textContent =
      missed.length === 0 ? "全問正解です！素晴らしい。" : `間違えた問題は ${missed.length} 問です。`;

    const area = $("#missedArea");
    area.innerHTML = "";
    if (missed.length > 0) {
      const title = document.createElement("h2");
      title.textContent = "間違えた問題";
      area.appendChild(title);
      const ol = document.createElement("ol");
      missed.forEach((q) => {
        const li = document.createElement("li");
        const qEl = document.createElement("div");
        qEl.textContent = q.q;
        const aEl = document.createElement("div");
        aEl.className = "meta";
        aEl.textContent = `正解：${q.choices[q.answer]}`;
        li.append(qEl, aEl);
        ol.appendChild(li);
      });
      area.appendChild(ol);
    }

    $("#retryWrong").disabled = missed.length === 0;
    show("result");
    renderHomeInfo();
  }

  // ---------- イベント ----------
  function bindEvents() {
    $("#start").addEventListener("click", () => {
      const cat = $("#category").value;
      const pool = cat ? QUESTIONS.filter((q) => q.category === cat) : QUESTIONS.slice();
      startQuiz(pool);
    });

    $("#review").addEventListener("click", () => {
      const pool = QUESTIONS.filter((q) => wrongIds.includes(q.id));
      startQuiz(pool);
    });

    $("#reset").addEventListener("click", () => {
      if (confirm("苦手問題の記録をすべて消去しますか？")) {
        wrongIds = [];
        saveWrongIds();
        renderHomeInfo();
      }
    });

    $("#next").addEventListener("click", nextQuestion);

    $("#quit").addEventListener("click", () => {
      if (confirm("クイズを中断してホームに戻りますか？")) {
        show("home");
        renderHomeInfo();
      }
    });

    $("#retry").addEventListener("click", () => {
      show("home");
      renderHomeInfo();
    });

    $("#retryWrong").addEventListener("click", () => {
      startQuiz(missed.slice());
    });
  }

  initHome();
  bindEvents();
  show("home");
})();
