(function () {
  "use strict";

  const WRONG_KEY = "aiStudyApp.wrongIds.v1";
  const STATS_KEY = "aiStudyApp.categoryStats.v1";
  const SVG_NS = "http://www.w3.org/2000/svg";
  const $ = (sel) => document.querySelector(sel);

  let wrongIds = loadWrongIds();
  let stats = loadStats(); // 分野ごとの回答数と正解数 { 分野名: { asked, correct } }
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
  function loadStats() {
    try {
      return JSON.parse(localStorage.getItem(STATS_KEY)) || {};
    } catch (e) {
      return {};
    }
  }
  function saveStats() {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  }

  // ---------- 画面切り替え ----------
  function show(screenId) {
    ["home", "quiz", "result", "statsScreen"].forEach((id) => {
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

  // 成績画面を開く（チャートはこの画面が表示されてから描く）
  function openStats() {
    show("statsScreen");
    drawRadar();
  }

  // ---------- 分野別の正答率（レーダーチャート） ----------
  function drawRadar() {
    const cats = [...new Set(QUESTIONS.map((q) => q.category))];
    const n = cats.length;
    const cx = 200, cy = 190, R = 100;
    const pt = (i, r) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    };
    const el = (name, attrs, text) => {
      const e = document.createElementNS(SVG_NS, name);
      Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
      if (text !== undefined) e.textContent = text;
      return e;
    };

    const svg = el("svg", { viewBox: "0 0 400 380", class: "radar", role: "img",
      "aria-label": "分野別の正答率のレーダーチャート" });

    // 目盛り線（25%・50%・75%・100%）
    [0.25, 0.5, 0.75, 1].forEach((level) => {
      const pts = cats.map((_, i) => pt(i, R * level).join(",")).join(" ");
      svg.appendChild(el("polygon", { points: pts, fill: "none", stroke: "#d1d5db", "stroke-width": 1 }));
    });

    // 軸と分野名
    cats.forEach((c, i) => {
      const [x, y] = pt(i, R);
      svg.appendChild(el("line", { x1: cx, y1: cy, x2: x, y2: y, stroke: "#d1d5db", "stroke-width": 1 }));
      const [lx, ly] = pt(i, R + 26);
      const anchor = lx < cx - 6 ? "end" : lx > cx + 6 ? "start" : "middle";
      const label = el("text", { x: lx, y: ly, "text-anchor": anchor, "font-size": 13, fill: "#1f2937" });
      // 長い分野名は「・」で折り返す
      c.split("・").forEach((part, k) => {
        label.appendChild(el("tspan", { x: lx, dy: k === 0 ? 0 : 13 }, k === 0 ? part : "・" + part));
      });
      svg.appendChild(label);
    });

    // 正答率のデータ（未学習の分野は中心）
    const rates = cats.map((c) => {
      const st = stats[c];
      return st && st.asked > 0 ? st.correct / st.asked : 0;
    });
    const dataPts = rates.map((r, i) => pt(i, R * r).join(",")).join(" ");
    svg.appendChild(el("polygon", { points: dataPts, fill: "rgba(37,99,235,0.25)", stroke: "#2563eb", "stroke-width": 2 }));
    rates.forEach((r, i) => {
      const [x, y] = pt(i, R * r);
      svg.appendChild(el("circle", { cx: x, cy: y, r: 3.5, fill: "#2563eb" }));
    });

    const box = $("#radar");
    box.innerHTML = "";
    box.appendChild(svg);

    // 分野ごとの正答率を一覧で表示（チャートの数値の代わり）
    const list = document.createElement("ul");
    list.className = "stat-list";
    cats.forEach((c) => {
      const st = stats[c];
      const li = document.createElement("li");
      li.textContent = st && st.asked > 0
        ? `${c}：${Math.round((st.correct / st.asked) * 100)}%（${st.correct} / ${st.asked} 問正解）`
        : `${c}：未回答`;
      list.appendChild(li);
    });
    box.appendChild(list);

    const learned = cats.filter((c) => stats[c] && stats[c].asked > 0).length;
    $("#statsInfo").textContent = learned === 0
      ? "まだ回答がありません。問題を解くと、分野ごとの正答率がここに表示されます。"
      : `回答した分野：${learned} / ${n}（外側ほど正答率が高い）`;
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

    // 分野ごとの成績を記録
    const st = stats[q.category] || { asked: 0, correct: 0 };
    st.asked++;
    if (isCorrect) st.correct++;
    stats[q.category] = st;
    saveStats();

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
      if (confirm("苦手問題と分野別の成績の記録をすべて消去しますか？")) {
        wrongIds = [];
        stats = {};
        saveWrongIds();
        saveStats();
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

  $("#openStats").addEventListener("click", openStats);
  $("#resultStats").addEventListener("click", openStats);
  $("#statsBack").addEventListener("click", () => {
    show("home");
    renderHomeInfo();
  });

  initHome();
  bindEvents();
  show("home");
})();
