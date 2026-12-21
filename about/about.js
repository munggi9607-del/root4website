/* ABOUT 화면 전용 스크립트 — 담당 병하
 * 팀 대화 문구는 GROUPS 데이터만 고치면 됩니다. */
{
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const now = () => {
    const d = new Date(), h = d.getHours();
    return `${h < 12 ? "오전" : "오후"} ${String(h % 12 || 12).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };

  /* ── 1-2. 세 그룹: 화면에 들어오면 카드와 수식이 차례로, 카드 ↔ 수식 서로 강조 ── */
  {
    const t3 = document.querySelector(".about-t3");
    if (t3) {
      const play = () => t3.classList.add("is-on");
      if (reduce) play();
      else {
        const t3Obs = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { play(); t3Obs.disconnect(); } }), { threshold: 0.3 });
        t3Obs.observe(t3);
      }
      const t3Focus = (g) => { if (g) t3.dataset.focus = g; else delete t3.dataset.focus; };
      t3.addEventListener("mouseover", (e) => t3Focus(e.target.closest("[data-g]")?.dataset.g));
      t3.addEventListener("mouseleave", () => t3Focus());
      t3.addEventListener("focusin", (e) => t3Focus(e.target.closest("[data-g]")?.dataset.g));
      t3.addEventListener("focusout", () => t3Focus());
    }
  }

  /* ── 쇼케이스 인터랙션: 연결 필드 · 키워드 띠 · 제목 등장 · 빛 · 자석 버튼 ── */
  {
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

    /* 1. 첫 화면 연결 필드 */
    const hz = document.querySelector(".about-hz");
    if (hz && !hz.querySelector(".about-field")) {
      const cv = document.createElement("canvas");
      cv.className = "about-field";
      cv.setAttribute("aria-hidden", "true");
      hz.prepend(cv);
      const ctx = cv.getContext("2d");
      let W = 0, H = 0, dpr = 1, pts = [], acc = "#7c5cff", dim = "#999", frame = 0, run = false, raf = 0;
      const mouse = { x: -9999, y: -9999, on: false };
      const size = () => {
        const r = cv.getBoundingClientRect();
        dpr = Math.min(2, devicePixelRatio || 1);
        W = r.width; H = r.height;
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const n = Math.min(fine ? 72 : 36, Math.round((W * H) / 16000));
        pts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25 }));
      };
      const colors = () => { acc = css("--surface-accent") || acc; dim = css("--text-tertiary") || dim; };
      const draw = () => {
        if (frame++ % 30 === 0) colors();
        ctx.clearRect(0, 0, W, H);
        const R = 130, M = 190;
        for (const p of pts) {
          if (!reduce) {
            p.x += p.vx; p.y += p.vy;
            if (p.x < 0 || p.x > W) p.vx *= -1;
            if (p.y < 0 || p.y > H) p.vy *= -1;
            if (mouse.on) {
              const dx = mouse.x - p.x, dy = mouse.y - p.y, d = Math.hypot(dx, dy);
              if (d < M && d > 1) { p.x += (dx / d) * 0.35; p.y += (dy / d) * 0.35; }
            }
          }
        }
        ctx.lineWidth = 1;
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i];
          for (let j = i + 1; j < pts.length; j++) {
            const b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < R) { ctx.globalAlpha = (1 - d / R) * 0.22; ctx.strokeStyle = dim; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
          }
          if (mouse.on) {
            const d = Math.hypot(a.x - mouse.x, a.y - mouse.y);
            if (d < M) { ctx.globalAlpha = (1 - d / M) * 0.7; ctx.strokeStyle = acc; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); }
          }
        }
        for (const p of pts) {
          const near = mouse.on && Math.hypot(p.x - mouse.x, p.y - mouse.y) < M;
          ctx.globalAlpha = near ? 0.9 : 0.35;
          ctx.fillStyle = near ? acc : dim;
          ctx.beginPath(); ctx.arc(p.x, p.y, near ? 2.4 : 1.6, 0, Math.PI * 2); ctx.fill();
        }
        if (mouse.on) { ctx.globalAlpha = 1; ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 4, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = 1;
      };
      const loop = () => { draw(); if (run) raf = requestAnimationFrame(loop); };
      const startLoop = () => { if (!run && !reduce && fine) { run = true; raf = requestAnimationFrame(loop); } };
      const stopLoop = () => { run = false; cancelAnimationFrame(raf); };
      size(); colors(); draw();
      requestAnimationFrame(() => cv.classList.add("is-ready"));
      new ResizeObserver(() => { size(); draw(); }).observe(hz);
      new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? startLoop() : stopLoop()))).observe(hz);
      document.addEventListener("visibilitychange", () => (document.hidden ? stopLoop() : startLoop()));
      if (fine) {
        hz.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true; });
        hz.addEventListener("pointerleave", () => { mouse.on = false; });
      }
    }

    /* 2. 키워드 띠: 기본 속도 + 스크롤 속도만큼 빨라지고, 방향에 따라 기울어짐 */
    const mq = document.querySelector(".about-mq");
    if (mq) {
      const track = mq.querySelector(".about-mq-track"), set = track.firstElementChild;
      for (let k = 0; k < 2; k++) track.appendChild(set.cloneNode(true));
      if (!reduce) {
        let x = 0, v = 0, dir = 1, lastY = scrollY, hover = false, on = false;
        mq.addEventListener("pointerenter", () => (hover = true));
        mq.addEventListener("pointerleave", () => (hover = false));
        addEventListener("scroll", () => { const dy = scrollY - lastY; lastY = scrollY; if (dy) dir = dy > 0 ? 1 : -1; v = Math.max(-40, Math.min(40, v + dy * 0.12)); }, { passive: true });
        const tick = () => {
          const w = set.offsetWidth || 1;
          x -= (hover ? 0.2 : 1) * dir * 0.5 + v * 0.3;
          v *= 0.9;
          if (x <= -w) x += w; if (x > 0) x -= w;
          track.style.transform = `translate3d(${x}px,0,0)`;
          if (on) requestAnimationFrame(tick);
        };
        new IntersectionObserver((es) => es.forEach((e) => { const was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(tick); })).observe(mq);
      }
    }

    /* 3. 섹션 제목: 줄마다 떠오름 */
    const heads = [...document.querySelectorAll(".about-heading")].filter((h) => !h.closest("[hidden], template"));
    heads.forEach((h) => {
      const parts = h.innerHTML.split(/<br\s*\/?>/i);
      h.innerHTML = parts.map((p, i) => `<span class="about-ln"><span style="--i:${i}">${p}</span></span>`).join("");
      h.classList.add("about-split");
    });
    if (reduce) heads.forEach((h) => h.classList.add("is-shown"));
    else {
      const hObs = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-shown"); hObs.unobserve(e.target); } }), { threshold: 0.6 });
      heads.forEach((h) => hObs.observe(h));
    }

    /* 4. 한눈에: 칸이 차례로 등장 + 커서를 따라가는 빛 */
    const wq = document.querySelector(".about-wq");
    if (wq) {
      if (!reduce) {
        wq.classList.add("is-fx");
        const wObs = new IntersectionObserver((es) => es.forEach((e) => {
          if (e.isIntersecting) { wq.classList.add("is-shown"); setTimeout(() => wq.classList.add("is-done"), 1100); wObs.disconnect(); }
        }), { threshold: 0.25 });
        wObs.observe(wq);
      }
      if (fine) wq.addEventListener("pointermove", (e) => {
        const li = e.target.closest("li"); if (!li) return;
        const r = li.getBoundingClientRect();
        li.style.setProperty("--mx", `${e.clientX - r.left}px`); li.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    }

    /* 5. 자석 버튼: 대화 안 버튼과 마지막 링크가 커서 쪽으로 살짝 끌려옴 */
    if (fine && !reduce) {
      let cur = null;
      document.addEventListener("pointermove", (e) => {
        const t = e.target.closest(".about-page .about-btn, .about-room-foot a, .about-how-nav button");
        if (cur && cur !== t) { cur.style.transform = ""; cur = null; }
        if (!t) return;
        cur = t; t.classList.add("about-mag");
        const r = t.getBoundingClientRect();
        const mx = (e.clientX - (r.left + r.width / 2)) * 0.25, my = (e.clientY - (r.top + r.height / 2)) * 0.35;
        t.style.transform = `translate(${mx}px, ${my}px)`;
      }, { passive: true });
    }
  }

  /* ── 2-0. 세 가지 원칙: 줄 단위 등장 ── */
  ;(() => {
    const rows = document.querySelectorAll("#why > li");
    rows.forEach((r) => r.querySelectorAll(".about-flow b, .about-flow i").forEach((el, i) => el.style.setProperty("--d", i)));
    if (!rows.length) return;
    if (!("IntersectionObserver" in window)) { rows.forEach((r) => r.classList.add("is-in")); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: 0.35 });
    rows.forEach((r) => io.observe(r));
  })();

  /* ── 3. 일하는 방식: 스크롤에 따라 단계와 그룹 켜기 ── */
  const steps = [...$("how-steps").children], howNav = $("how-nav"), bar = $("how-bar");
  let curStep = -1;
  function setStep(i) {
    if (i === curStep) return;
    curStep = i;
    steps.forEach((s, j) => s.classList.toggle("is-on", j === i));
    howNav.querySelectorAll("button").forEach((b, j) => { b.classList.toggle("is-on", j === i); b.setAttribute("aria-current", j === i ? "step" : "false"); });
    bar.style.width = `${((i + 1) / steps.length) * 100}%`;
  }
  howNav.addEventListener("click", (e) => {
    const b = e.target.closest("[data-i]");
    if (b) steps[+b.dataset.i].scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  });
  const stepObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) setStep(steps.indexOf(en.target)); });
  }, { rootMargin: "-45% 0px -45% 0px" });
  steps.forEach((s) => stepObs.observe(s));
  setStep(0);

  /* ── 섹션 나타나기 ── */
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); revealObs.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -10% 0px" });
  document.querySelectorAll(".about-reveal").forEach((el) => (reduce ? el.classList.add("is-in") : revealObs.observe(el)));

  /* ── 4. 팀 대화 ── */
  const GROUPS = [
    {
      id: "ax", tab: "AX 그룹", i: "A", who: "AX 그룹 · 기획 담당", lens: "사용자 경험",
      greet: "안녕하세요, AX 그룹 기획 담당이에요. AI와 디지털로 서비스 경험을 새로 설계해요. 어떤 게 궁금하세요?",
      top: ["what", "how", "made"],
      nodes: {
        what: { q: "AX 그룹은 무슨 일을 해요?", a: "서비스를 처음 기획하는 단계부터 화면 설계, 구축까지 맡아요. 요즘은 “AI를 어디에 써야 진짜 편해질까”를 같이 고민하는 일이 많아요.", next: ["ai"] },
        ai: { q: "AI 기획은 어떻게 시작해요?", a: "“AI로 뭘 할까”보다 “누구의 어떤 수고를 덜까”를 먼저 정해요. 작은 범위로 시험해 보고, 효과를 확인하며 넓혀요." },
        how: { q: "어떻게 일해요?", a: "문제를 정의하고(Discover), 같은 기준 위에서 설계와 구현을 함께 진행하고(Design & Build), 오픈 이후에는 데이터를 보며 서비스를 키워요(Operate & Grow). 단계마다 담당이 바뀌지 않아요.", next: ["team"] },
        team: { q: "디자인·개발이랑은 어떻게 같이 해요?", a: "첫 회의부터 디자인·개발 담당이 함께 들어와요. 같은 보드를 보며 바로 시안을 만들어요." },
        made: { q: "어떤 걸 만들어 봤어요?", a: "앱·플랫폼부터 AI 서비스까지, 여러 산업의 프로젝트를 만들어 왔어요. 프로젝트 보드에서 직접 둘러보실 수 있어요.", link: "projects" },
      },
    },
    {
      id: "mk", tab: "마케팅그룹", i: "M", who: "마케팅그룹 · 브랜드 전략 담당", lens: "고객 접점",
      greet: "안녕하세요, 마케팅그룹 브랜드 전략 담당이에요. 브랜드가 고객과 만나는 순간을 설계하고 키워요. 무엇을 알려 드릴까요?",
      top: ["what", "with", "after"],
      nodes: {
        what: { q: "마케팅그룹은 무슨 일을 해요?", a: "브랜드 리뉴얼, 캠페인, 채널 운영을 맡아요. 고객이 브랜드를 처음 만나는 순간부터 다시 찾아오는 순간까지 하나로 봐요.", next: ["brand"] },
        brand: { q: "브랜드 리뉴얼은 어디서부터 해요?", a: "지금 브랜드가 고객에게 어떻게 기억되는지부터 확인해요. 바꿀 것과 지킬 것을 나누는 게 리뉴얼의 시작이에요." },
        with: { q: "AX 그룹이랑은 어떻게 같이 해요?", a: "서비스를 만드는 단계부터 같이 들어가요. 오픈 뒤에 어떻게 알릴지까지 미리 설계하니까, 만든 것과 알리는 것이 따로 놀지 않아요." },
        after: { q: "오픈한 다음엔요?", a: "반응을 보며 다음 걸음을 정해요. 운영하며 쌓인 숫자를 AX 그룹과 같이 보고 개선 범위를 잡아요." },
      },
    },
    {
      id: "bz", tab: "경영그룹", i: "B", who: "경영그룹 · PM", lens: "실현 가능성",
      greet: "안녕하세요, 경영그룹 PM이에요. 프로젝트가 끝까지 안정적으로 굴러가도록 일정과 범위를 챙겨요. 편하게 물어보세요.",
      top: ["what", "first", "scope"],
      nodes: {
        what: { q: "경영그룹은 무슨 일을 해요?", a: "프로젝트가 비즈니스 목표대로 움직이도록 방향과 일정, 범위를 챙겨요. 세 그룹이 함께 움직일 수 있게 판을 짜는 역할이에요." },
        first: { q: "첫 회의에선 뭘 해요?", a: "고민과 목표를 듣고, 세 그룹이 함께 “첫 오픈에 꼭 필요한 것”을 추려요. 회의가 끝나면 다음 단계 제안 메모로 정리해 드려요.", link: "contact" },
        scope: { q: "범위는 어떻게 정해요?", a: "처음부터 전부 만들기보다 첫 오픈 범위를 작게 잡고, 운영하며 키우는 방식을 제안드려요. 그래야 빠르게 검증하고, 확실하게 키울 수 있어요." },
      },
    },
  ];
  const LINKS = {
    projects: { label: "작업 보러 가기" },
    contact: { label: "프로젝트 이야기하기" },
  };
  /* 다른 메뉴로 이동: 주소는 shared/routes.js의 주소표에서만 가져옵니다 */
  const go = (k) => setTimeout(() => { location.href = ROOT4.href(k); }, reduce ? 0 : 400);

  const tabs = $("tabs"), panels = $("panels");
  const rooms = {};
  let answered = 0, offered = false;

  tabs.innerHTML = GROUPS.map((g, i) => `<button type="button" role="tab" class="about-tab" id="tab-${g.id}" aria-controls="panel-${g.id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${esc(g.tab)} <span>${esc(g.lens)}</span></button>`).join("");
  panels.innerHTML = GROUPS.map((g, i) => `
    <div class="about-panel" role="tabpanel" id="panel-${g.id}" aria-labelledby="tab-${g.id}" ${i ? "hidden" : ""}>
      <div class="about-chat-head">
        <p><span class="about-avatar about-avatar--md" aria-hidden="true">${g.i}</span><span><b>${esc(g.who)}</b><small>자주 묻는 질문</small></span></p>
        <div class="about-chat-tools">
          <button class="about-skip" type="button" data-skip hidden>바로 보기 <span aria-hidden="true">»</span></button>
          <button class="about-skip" type="button" data-restart>처음부터 <span aria-hidden="true">↺</span></button>
        </div>
      </div>
      <div class="about-log" role="log" aria-live="polite" aria-label="${esc(g.tab)} 대화"></div>
      <div class="about-choices">
        <p id="label-${g.id}">이렇게 물어볼 수 있어요</p>
        <div class="about-chips" role="group" aria-labelledby="label-${g.id}"></div>
      </div>
    </div>`).join("");

  function select(id, focus) {
    GROUPS.forEach((g) => {
      const on = g.id === id, t = $("tab-" + g.id);
      t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1;
      $("panel-" + g.id).hidden = !on;
      if (on && focus) t.focus();
    });
    if (!rooms[id].started) start(id);
  }
  tabs.addEventListener("click", (e) => { const t = e.target.closest("[role=tab]"); if (t) select(t.id.slice(4)); });
  tabs.addEventListener("keydown", (e) => {
    const ids = GROUPS.map((g) => g.id), cur = ids.indexOf(document.activeElement.id.slice(4));
    if (cur < 0) return;
    const map = { ArrowRight: (cur + 1) % ids.length, ArrowLeft: (cur - 1 + ids.length) % ids.length, Home: 0, End: ids.length - 1 };
    if (e.key in map) { e.preventDefault(); select(ids[map[e.key]], true); }
  });

  GROUPS.forEach((g) => {
    const p = $("panel-" + g.id);
    const room = rooms[g.id] = { g, log: p.querySelector(".about-log"), chips: p.querySelector(".about-chips"), skipBtn: p.querySelector("[data-skip]"), asked: new Set(), run: 0, skip: false, started: false };
    room.chips.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      room.wantFocus = true;
      const v = b.dataset.go;
      if (v === "@other") return goOther(g.id);
      if (v === "@restart") return start(g.id);
      if (v === "@start") return wantStart(room);
      ask(g.id, v);
    });
    room.skipBtn.addEventListener("click", () => { room.skip = true; room.skipBtn.hidden = true; });
    p.querySelector("[data-restart]").addEventListener("click", () => start(g.id));
  });

  const wait = (room, ms, id) => new Promise((res) => {
    if (reduce || room.skip) return res(id === room.run);
    setTimeout(() => res(id === room.run), ms);
  });
  function add(room, html) {
    const box = document.createElement("div");
    box.innerHTML = html.trim();
    const node = box.firstElementChild;
    room.log.appendChild(node);
    room.log.scrollTo({ top: room.log.scrollHeight, behavior: reduce || room.skip ? "auto" : "smooth" });
    return node;
  }
  const botMsg = (room, text, sys) => add(room, `<div class="about-msg"><p class="about-msg-meta"><span class="about-avatar${sys ? " about-avatar--accent" : ""}" aria-hidden="true">${sys ? "R" : room.g.i}</span>${sys ? "Root4" : esc(room.g.who)} <time>${now()}</time></p><p class="about-bubble">${esc(text)}</p></div>`);
  const meMsg = (room, text) => add(room, `<div class="about-msg about-msg--me"><p class="about-bubble about-bubble--me">${esc(text)}</p></div>`);

  /* 대화 안에서 나오는 다음 행동 (작업 보기 / 프로젝트 이야기) */
  function offer(room, text) {
    const el = add(room, `<div class="about-msg about-offer">
      <p class="about-msg-meta"><span class="about-avatar about-avatar--accent" aria-hidden="true">R</span>Root4 <time>${now()}</time></p>
      <div class="about-offer-card"><p>${esc(text)}</p>
        <div class="about-offer-actions">
          <button type="button" class="about-btn about-btn--accent" data-act="contact">프로젝트 이야기하기 <span aria-hidden="true">↗</span></button>
          <button type="button" class="about-btn about-btn--outline" data-act="projects">작업 보러 가기 <span aria-hidden="true">↗</span></button>
        </div></div></div>`);
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      meMsg(room, b.dataset.act === "contact" ? "프로젝트 이야기하고 싶어요." : "작업 먼저 볼게요.");
      go(b.dataset.act);
    });
  }

  function setChips(room, list) {
    room.chips.innerHTML = list.map((c) => `<button type="button" class="about-chip${c.go[0] === "@" ? " about-chip--meta" : ""}" data-go="${esc(c.go)}">${esc(c.label)}</button>`).join("");
    room.chips.parentElement.hidden = !list.length;
    if (room.wantFocus) room.chips.firstElementChild?.focus({ preventScroll: true });
    room.wantFocus = false;
  }
  function nextChips(room, after) {
    const g = room.g, qs = [];
    (after?.next || []).forEach((k) => !room.asked.has(k) && qs.push({ label: g.nodes[k].q, go: k }));
    g.top.forEach((k) => !room.asked.has(k) && !qs.some((q) => q.go === k) && qs.push({ label: g.nodes[k].q, go: k }));
    const out = qs.slice(0, 2);
    out.push(qs.length ? { label: "다른 그룹 이야기 듣기", go: "@other" } : { label: "이제 이야기 시작할래요", go: "@start" });
    if (!qs.length) out.unshift({ label: "다른 그룹 이야기 듣기", go: "@other" });
    return out.slice(0, 3);
  }

  function start(id) {
    const room = rooms[id];
    room.run++; room.skip = false; room.started = true; room.asked.clear();
    room.skipBtn.hidden = true;
    room.log.innerHTML = "";
    botMsg(room, room.g.greet);
    setChips(room, room.g.top.map((k) => ({ label: room.g.nodes[k].q, go: k })));
  }

  async function ask(id, key) {
    const room = rooms[id], node = room.g.nodes[key], run = ++room.run;
    room.skip = false;
    room.asked.add(key);
    setChips(room, []);
    meMsg(room, node.q);
    const t = add(room, `<p class="about-typing"><span class="about-avatar" aria-hidden="true">${room.g.i}</span>${esc(room.g.tab)} 답변 준비 중<i></i><i></i><i></i></p>`);
    room.skipBtn.hidden = reduce;
    if (!(await wait(room, 1100, run))) return;
    t.remove();
    botMsg(room, node.a);
    room.skipBtn.hidden = true;
    answered++;
    if (node.link) {
      const L = LINKS[node.link];
      add(room, `<p class="about-msg-link"><a class="about-btn about-btn--ghost" href="${esc(ROOT4.href(node.link))}">${esc(L.label)} <span aria-hidden="true">↗</span></a></p>`);
    }
    /* 두 번째 답변 뒤 한 번, ROOT4가 다음 행동을 제안 */
    if (answered >= 2 && !offered) {
      offered = true;
      if (!(await wait(room, 700, run))) return;
      offer(room, "더 궁금한 건 계속 물어보셔도 되고, 준비되셨다면 바로 시작할 수도 있어요.");
    }
    if (!(await wait(room, 300, run))) return;
    setChips(room, nextChips(room, node));
  }

  function wantStart(room) {
    setChips(room, []);
    meMsg(room, "이제 이야기 시작할래요.");
    closing(room);
    setChips(room, [{ label: "다른 그룹 이야기 듣기", go: "@other" }, { label: "처음부터 다시", go: "@restart" }]);
  }

  function goOther(id) {
    const ids = GROUPS.map((g) => g.id);
    const next = ids.find((k) => !rooms[k].started && k !== id) || ids[(ids.indexOf(id) + 1) % ids.length];
    select(next, true);
    $("tab-" + next).scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
  }

  /* ── 5. 마무리: 팀 대화 마지막 단계에서 노출 ── */
  function closing(room) {
    add(room, `<div class="about-msg about-closing"><p class="about-msg-meta"><span class="about-avatar about-avatar--accent" aria-hidden="true">R</span>Root4 <time>${now()}</time></p><p class="about-end-bubble">오늘 둘러본 이야기,<br>같은 테이블에서 이어가 볼까요?</p></div>`);
    const replies = add(room, `<div class="about-end-replies">
      <button type="button" class="about-btn about-btn--primary" data-end="contact">네, 프로젝트 이야기할래요 <span aria-hidden="true">↗</span></button>
      <button type="button" class="about-btn about-btn--outline" data-end="projects">작업 먼저 볼게요 <span aria-hidden="true">↗</span></button></div>`);
    replies.addEventListener("click", (e) => {
      const b = e.target.closest("[data-end]");
      if (!b) return;
      const k = b.dataset.end;
      meMsg(room, k === "contact" ? "네, 프로젝트 이야기할래요." : "작업 먼저 볼게요.");
      go(k);
    });
  }

  select(GROUPS[0].id);
}
