/*
 * ROOTKIT 화면 전용 스크립트 — 담당 혜린
 * 브리프: ../screens/rootkit.md
 *
 * 1. Work Process: 단계 카드 펼치기
 * 2. Playground: 01 Grid → 02 Card → 03 Screen → 04 Prototype
 * 3. Essentials: 시간 장면(처음부터 vs RootKit) → 네 겹이 쌓이는 장면
 *
 * 견본 값과 선택지는 kit.js(window.ROOTKIT_KIT)와 kit.css에 있습니다.
 */
(function () {
  var KIT = window.ROOTKIT_KIT;
  if (!KIT) return;

  /* ────────────────────────────────────────────
   * 작업 프로세스 내용 (초기안 — 실제 작업 방식에 맞춰 여기만 고칩니다)
   * ──────────────────────────────────────────── */
  var PROCESS = [
    {
      name: "Discover", ko: "발견",
      summary: "프로젝트와 사용자를 깊이 이해합니다.",
      tasks: ["프로젝트 및 서비스 분석", "사용자와 비즈니스 요구사항 파악"],
      methods: ["이해관계자 인터뷰", "경쟁 서비스 분석", "데이터 리뷰"],
      output: "분석 리포트, 요구사항 정의서"
    },
    {
      name: "Define", ko: "정의",
      summary: "무엇을, 어떤 방향으로 만들지 정합니다.",
      tasks: ["서비스 구조 및 방향성 정의", "UX 전략 및 디자인 방향 설정"],
      methods: ["정보 구조(IA)", "사용자 흐름", "디자인 원칙"],
      output: "IA, 화면 흐름도, 디자인 방향"
    },
    {
      name: "Design", ko: "설계",
      summary: "ROOTKIT으로 빠르게 그리고, 넓게 펼쳐 봅니다.",
      tasks: ["디자인 시스템 및 베이직 요소 활용", "UI 설계 및 다양한 디자인 베리에이션 제작"],
      methods: ["ROOTKIT 토큰", "ROOTKIT 컴포넌트", "베리에이션 시안"],
      output: "UI 디자인, 베리에이션 시안",
      kit: true
    },
    {
      name: "Develop", ko: "구현",
      summary: "같은 규칙을 코드로 옮겨 그대로 구현합니다.",
      tasks: ["설계된 디자인을 기반으로 구현", "개발 효율성과 일관성 확보"],
      methods: ["토큰 기반 스타일", "공통 컴포넌트", "디자인 QA"],
      output: "동작하는 화면, 공통 컴포넌트",
      kit: true
    },
    {
      name: "Evolve", ko: "개선",
      summary: "써 보고, 고치고, 다시 키웁니다.",
      tasks: ["결과물 검토 및 개선", "지속적인 업데이트와 최적화"],
      methods: ["사용성 점검", "지표 리뷰", "시스템 업데이트"],
      output: "개선안, 업데이트된 ROOTKIT"
    }
  ];

  /* ── 도움 함수 ── */
  /* 줄글: 마침표로 끝나는 문장 다음은 줄을 바꿉니다 (". " → 줄바꿈, white-space: pre-line)
   * 너비에 따른 줄바꿈은 띄어쓰기 단위 (.rootkit의 word-break: keep-all) */
  var SENTENCE_END = /\.[ \t]+(?=\S)/g;
  function hasSentences(t) { SENTENCE_END.lastIndex = 0; return SENTENCE_END.test(t); }
  function lineBreak(t) { return t.replace(SENTENCE_END, ".\n"); }
  function breakSentences(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        if (!p || /^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(p.nodeName)) return NodeFilter.FILTER_REJECT;
        return hasSentences(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    });
    var list = [];
    while (walker.nextNode()) list.push(walker.currentNode);
    list.forEach(function (n) {
      n.nodeValue = lineBreak(n.nodeValue);
      n.parentNode.classList.add("rootkit-lines");
    });
  }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === "text") {
          var t = String(attrs[k]);
          if (hasSentences(t)) { node.textContent = lineBreak(t); node.classList.add("rootkit-lines"); }
          else node.textContent = t;
        }
        else if (k === "html") node.innerHTML = attrs[k];
        else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach(function (c) {
      if (c) node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }
  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function find(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  /* 하나만 고르는 묶음 (Chip, role=radiogroup) — 좌우·위아래 화살표로 옮깁니다 */
  function radioGroup(container, options, current, onChange, extra) {
    container.setAttribute("role", "radiogroup");
    var buttons = options.map(function (opt) {
      var b = el("button", {
        type: "button",
        class: "rootkit-chip",
        role: "radio",
        "data-value": opt.id
      }, extra ? extra(opt) : [opt.label]);
      b.addEventListener("click", function () { onChange(opt.id); });
      container.appendChild(b);
      return b;
    });
    container.addEventListener("keydown", function (e) {
      var keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (!(e.key in keys)) return;
      e.preventDefault();
      var i = buttons.indexOf(document.activeElement);
      if (i < 0) return;
      var next = buttons[(i + keys[e.key] + buttons.length) % buttons.length];
      next.focus();
      next.click();
    });
    return {
      sync: function (value) {
        buttons.forEach(function (b) {
          var on = b.getAttribute("data-value") === value;
          b.setAttribute("aria-checked", String(on));
          b.tabIndex = on ? 0 : -1;
        });
      }
    };
  }

  /* ────────────────────────────────────────────
   * 1. Work Process
   * ──────────────────────────────────────────── */
  (function () {
    var list = document.querySelector("[data-process]");
    if (!list) return;
    var items = [];
    var hoverTimer = null;
    /* 마우스로 펼치기는 단계가 가로로 놓이는 넓은 화면에서만 (세로로 쌓이면 높이가 출렁여서) */
    var canHover = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1051px)");

    PROCESS.forEach(function (step, i) {
      var id = "rootkit-step-" + (i + 1);
      var detail = el("div", { class: "rootkit-step-detail", id: id + "-detail", role: "region", "aria-labelledby": id + "-btn" }, [
        el("div", { class: "rootkit-step-detail-inner" }, [
          el("div", { class: "rootkit-step-block" }, [
            el("p", { class: "rootkit-step-label", text: "하는 일" }),
            el("ul", { class: "rootkit-step-tasks" }, step.tasks.map(function (t) { return el("li", { text: t }); }))
          ]),
          el("div", { class: "rootkit-step-block" }, [
            el("p", { class: "rootkit-step-label", text: "쓰는 방법" }),
            el("ul", { class: "rootkit-step-tags" }, step.methods.map(function (t) { return el("li", { text: t }); }))
          ]),
          el("div", { class: "rootkit-step-block" }, [
            el("p", { class: "rootkit-step-label", text: "결과물" }),
            el("p", { class: "rootkit-step-output", text: step.output })
          ])
        ])
      ]);

      var btn = el("button", {
        type: "button",
        class: "rootkit-step-btn",
        id: id + "-btn",
        "aria-expanded": "false",
        "aria-controls": id + "-detail"
      }, [
        el("span", { class: "rootkit-step-top", "aria-hidden": "true" }, [
          el("span", { class: "rootkit-step-no", text: pad2(i + 1) }),
          el("span", { class: "rootkit-step-line" })
        ]),
        el("span", { class: "rootkit-step-name" }, [
          el("span", { class: "rootkit-step-en", text: step.name.toUpperCase() }),
          el("span", { class: "rootkit-step-ko", text: step.ko })
        ]),
        el("span", { class: "rootkit-step-summary", text: step.summary }),
        step.kit ? el("span", { class: "rootkit-step-kit", text: "ROOTKIT 활용" }) : null
      ]);

      var li = el("li", { class: "rootkit-step" }, [btn, detail]);
      list.appendChild(li);
      items.push({ li: li, btn: btn });

      btn.addEventListener("click", function () { open(i); });
      li.addEventListener("mouseenter", function () {
        if (!canHover.matches) return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(function () { open(i); }, 140);
      });
      li.addEventListener("mouseleave", function () { clearTimeout(hoverTimer); });
    });

    function open(index) {
      items.forEach(function (it, i) {
        var on = i === index;
        it.li.classList.toggle("is-open", on);
        it.li.classList.toggle("is-passed", i < index);
        it.btn.setAttribute("aria-expanded", String(on));
      });
    }
    open(0);
  })();

  /* ────────────────────────────────────────────
   * 2. Playground — 01 Grid → 02 Card → 03 Screen → 04 Prototype
   *    앞 단계에서 고른 값은 뒤 단계에 모두 그대로 적용됩니다.
   *    단계마다 미리보기 안에 "다음으로 넘어가는 자리"가 하나씩 있습니다.
   * ──────────────────────────────────────────── */
  var kitNodes = Array.prototype.slice.call(document.querySelectorAll(".rootkit-kit"));

  (function () {
    var controls = document.querySelector("[data-controls]");
    var stage = document.querySelector("[data-stage]");
    if (!controls || !stage) return;

    var STEPS = [
      { name: "Grid", hint: "화면을 나누는 바탕입니다. 보라 띠가 열(Column), 띠 사이가 Gutter, 양 끝이 Margin입니다. 다 정했다면 강조된 카드 자리를 눌러 보세요." },
      { name: "Card", hint: "카드 하나의 규칙을 정합니다. 다 정했다면 카드 옆 빈자리를 눌러 화면에 배열해 보세요." },
      { name: "Screen", hint: "1단계 그리드 위에 2단계 카드를 배열해 홈 화면을 완성합니다. 다 됐다면 휴대폰 옆 재생 버튼을 눌러 보세요." },
      { name: "Prototype", hint: null }
    ];
    var PROTO = 3;
    var PHONE_H = 320 * 19.5 / 9; /* 목업 원래 높이 (폭 320, 비율 9:19.5) */

    var D = KIT.defaults;
    var H = KIT.home;
    var S = {};
    var step = 0;
    var gridView = false; /* 03 Screen의 Grid View (보기 옵션, 기본 꺼짐) */
    var home = { cat: H.categories[0], query: "" };
    var beckoned = false; /* 04에서 카드를 한 번 누르면 손짓을 멈춤 */

    function resetState() { Object.keys(D).forEach(function (k) { S[k] = D[k]; }); }
    resetState();

    var tool = document.querySelector("[data-tool]");
    var tabsBox = document.querySelector("[data-tabs]");
    var panel = document.querySelector("[data-panel]");
    var resetBtn = document.querySelector("[data-reset]");
    var restartBtn = document.querySelector("[data-restart]");
    var controlsTitle = document.querySelector("[data-controls-title]");
    var nextBtn = document.querySelector("[data-next]");
    var viewCard = stage.querySelector('[data-view="card"]');
    var viewPhone = stage.querySelector('[data-view="phone"]');
    var previewSlot = stage.querySelector("[data-preview-slot]");
    var protoHead = stage.querySelector("[data-proto-head]");
    var phoneFit = stage.querySelector("[data-phone-fit]");

    var syncers = [];
    var ARROWS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    function smooth() { return matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"; }

    /* ── 스텝바 (미리보기 맨 위) ──
     * 완료: 체크 + 이름 / 진행 중: 번호 + 이름 / 진행 전: 번호만
     * 한 번이라도 들어가 본 단계는 '완료'로 남습니다. */
    var visited = 0; /* 들어가 본 가장 뒤 단계 */
    /* 다음 단계 자리(+·▶) 강조: 처음엔 조용히, 그 단계에서 값을 바꾸고 잠시 뒤에 신호.
     * 값을 연달아 바꾸는 동안은 기다렸다가, 손을 멈추면 켜집니다. 한 번 켜진 단계는 그대로 둡니다. */
    var CTA_DELAY = 3500; /* 마지막으로 값을 바꾼 뒤 이만큼 손을 멈추면 신호 */
    var ctaReady = {};
    var ctaTimer = null;
    var CTA_IDLE = 6000; /* 아무것도 바꾸지 않으면 단계에 들어오고 이만큼 뒤에 신호 */
    function armCta(delay) {
      if (ctaReady[step] || step === PROTO) return;
      var at = step;
      clearTimeout(ctaTimer);
      ctaTimer = setTimeout(function () {
        ctaReady[at] = true;
        if (step === at) stage.classList.add("is-cta-ready");
      }, delay);
    }
    /* 값을 바꾸면 3.5초로 다시 셈 (바꿀 때마다 처음부터) */
    function noteChange() { armCta(CTA_DELAY); }
    var STATE_LABEL = { done: "완료", current: "진행 중", todo: "진행 전" };
    var tabs = STEPS.map(function (st, i) {
      var t = el("button", {
        type: "button",
        class: "rootkit-stepper-btn",
        id: "rootkit-tab-" + (i + 1),
        "aria-controls": "rootkit-tool-panel"
      }, [
        el("span", { class: "rootkit-stepper-dot", "aria-hidden": "true" }, [
          el("span", { class: "rootkit-stepper-no", text: String(i + 1) }),
          el("span", { class: "rootkit-stepper-check", text: "✓" })
        ]),
        el("span", { class: "rootkit-stepper-name", text: st.name }),
        el("span", { class: "rootkit-sr", "data-state-text": "" })
      ]);
      /* 스텝바 이동은 연출 없이 바로 (연출은 미리보기 안 다음 자리·Next로 넘어갈 때만) */
      t.addEventListener("click", function () { if (!busy) go(i); });
      tabsBox.appendChild(el("li", { class: "rootkit-stepper-item" }, [t]));
      return t;
    });

    /* ── 조작 패널: 단계마다 하나 (04는 비움) ── */
    var panels = STEPS.map(function () {
      var p = el("div", { class: "rootkit-step-controls" });
      controls.insertBefore(p, document.querySelector("[data-controls-foot]"));
      return p;
    });

    /* 글자 표시(A·B)가 없는 묶음은 단계 하나짜리라 제목을 보이지 않고(위 고정 줄에 단계 이름이 있음),
     * 대신 단계 설명을 강조해서 보여 줍니다. 화면 읽기용 이름은 aria-label로 남깁니다. */
    function group(parent, letter, title, hint) {
      var box = letter
        ? el("fieldset", { class: "rootkit-group" }, [
            el("legend", { class: "rootkit-group-title" }, [
              el("span", { class: "rootkit-group-letter", "aria-hidden": "true", text: letter }),
              title
            ])
          ])
        : el("fieldset", { class: "rootkit-group", "aria-label": title });
      if (hint) box.appendChild(el("p", { class: letter ? "rootkit-group-hint" : "rootkit-group-hint rootkit-step-hint", text: hint }));
      parent.appendChild(box);
      return box;
    }

    function choiceRow(parent, label, key, options, extra) {
      var labelId = "rootkit-ctl-" + key;
      var row = el("div", { class: "rootkit-ctl" }, [el("p", { class: "rootkit-ctl-label", id: labelId, text: label })]);
      var chips = el("div", { class: "rootkit-chips", "aria-labelledby": labelId });
      row.appendChild(chips);
      parent.appendChild(row);
      var rg = radioGroup(chips, options, S[key], function (v) { set(key, v); }, extra);
      syncers.push(function () { rg.sync(S[key]); });
    }

    /* 간격 슬라이더: 정해 둔 단계에만 멈춥니다 */
    function slider(parent, label, key, steps, onlyWhen) {
      var id = "rootkit-ctl-" + key;
      var out = el("output", { class: "rootkit-ctl-value", for: id });
      var input = el("input", {
        class: "rootkit-range",
        type: "range",
        id: id,
        min: "0",
        max: String(steps.length - 1),
        step: "1"
      });
      /* 눈금 위치 = 손잡이 가운데 (손잡이 폭 16의 절반 8만큼 안쪽에서 시작) */
      var ticks = el("div", { class: "rootkit-range-ticks", "aria-hidden": "true" },
        steps.map(function (v, i) {
          return el("span", { text: String(v), style: "left: calc(8px + (100% - 16px) * " + i + " / " + (steps.length - 1) + ")" });
        }));
      var row = el("div", { class: "rootkit-ctl" }, [
        el("div", { class: "rootkit-ctl-head" }, [el("label", { class: "rootkit-ctl-label", for: id, text: label }), out]),
        input,
        ticks
      ]);
      parent.appendChild(row);
      input.addEventListener("input", function () { set(key, steps[Number(input.value)]); });
      syncers.push(function () {
        var idx = steps.indexOf(S[key]);
        if (idx < 0) idx = 0;
        input.value = String(idx);
        input.style.setProperty("--fill", (idx / (steps.length - 1)) * 100 + "%");
        input.setAttribute("aria-valuetext", S[key] + "px");
        out.textContent = S[key] + "px";
        ticks.querySelectorAll("span").forEach(function (t, i) { t.classList.toggle("is-on", i === idx); });
        if (onlyWhen) row.hidden = !onlyWhen();
      });
    }

    /* 01 Grid */
    var g1 = group(panels[0], null, "Grid", STEPS[0].hint);
    choiceRow(g1, "열 개수", "cols", KIT.grid.columns);
    slider(g1, "Margin", "margin", KIT.grid.margins);
    slider(g1, "Gutter", "gutter", KIT.grid.gutters);

    /* 02 Card */
    panels[1].appendChild(el("p", { class: "rootkit-group-hint rootkit-step-hint", text: STEPS[1].hint }));
    /* A. 카드 전체에 적용 */
    var gA = group(panels[1], "A", "Layout", "카드 전체에 적용돼요. 배지·글·이미지·버튼이 함께 바뀝니다.");
    choiceRow(gA, "컬러 테마", "theme", KIT.themes, function (opt) {
      return [
        el("span", { class: "rootkit-theme-dot rootkit-kit", "data-kit-theme": opt.id, "aria-hidden": "true" }),
        opt.label
      ];
    });
    choiceRow(gA, "정렬", "align", KIT.aligns);
    slider(gA, "Padding", "cardPadding", KIT.spacing);
    slider(gA, "요소 사이 Gap", "gap", KIT.spacing);
    /* B. 카드 안 버튼에만 적용 */
    var gB = group(panels[1], "B", "Button", "카드 안 버튼에만 적용돼요.");
    choiceRow(gB, "형태", "type", KIT.types);
    choiceRow(gB, "크기", "size", KIT.sizes);
    choiceRow(gB, "모서리", "radius", KIT.radii);
    choiceRow(gB, "너비", "buttonWidth", KIT.buttonWidths);
    /* 버튼 Padding은 너비가 Hug일 때만 나타납니다 (Fill·Fixed는 너비가 정해져 있어서) */
    slider(gB, "Padding", "buttonPadding", KIT.spacing, function () { return S.buttonWidth === "hug"; });
    choiceRow(gB, "상태", "state", KIT.states);

    /* 03 Screen */
    var g3 = group(panels[2], null, "Screen", STEPS[2].hint);
    var gridViewSwitch = el("button", {
      type: "button",
      role: "switch",
      class: "rootkit-switch",
      "aria-checked": "false",
      "aria-labelledby": "rootkit-ctl-gridview"
    }, [el("span", { class: "rootkit-switch-knob", "aria-hidden": "true" })]);
    gridViewSwitch.addEventListener("click", function () { gridView = !gridView; noteChange(); render(); });
    g3.appendChild(el("div", { class: "rootkit-ctl rootkit-switch-row" }, [
      el("span", { class: "rootkit-ctl-label", id: "rootkit-ctl-gridview", text: "Grid View" }),
      gridViewSwitch
    ]));
    choiceRow(g3, "카드 배열", "layout", KIT.layouts);
    choiceRow(g3, "상단 영역", "header", KIT.headers);
    choiceRow(g3, "하단 메뉴", "nav", KIT.navs);

    /* ────────────────────────────────────────────
     * 카드: 배지 → 타이틀 → 서브타이틀 → 이미지 → 버튼
     * 02의 미리보기와 03·04의 홈 화면이 같은 카드를 씁니다.
     * 이미지 자리: 그 규칙을 줄여 그린 썸네일 (키트 색을 따라 바뀜, 임시)
     * ──────────────────────────────────────────── */
    /* 이미지 자리: 빛으로 그린 추상 이미지 (어두운 바탕 + 테마 색 빛, 임시)
     * 색은 키트 테마를 따라 바뀝니다. 같은 카드가 여러 번 그려져서 SVG id는 매번 새로 만듭니다. */
    var artUid = 0;
    function streaks(n) {
      var xs = [14, 24, 33, 44, 52, 58, 64, 70, 76, 80, 85, 91, 97, 104, 112, 121, 133, 146];
      return xs.map(function (x, k) {
        var w = [0.6, 1.4, 0.8, 2.4, 1, 0.5, 1.8, 0.7, 2.8, 0.6, 1.2, 2, 0.8, 1.6, 0.6, 2.2, 0.9, 1.4][k];
        var cls = k % 3 === 0 ? "a-p300" : k % 3 === 1 ? "a-p500" : "a-white";
        var dim = cls === "a-white" ? 0.55 : 1;
        var op = [0.35, 0.8, 0.5, 0.9, 0.4, 0.7, 1, 0.45, 0.85, 1, 0.6, 0.9, 0.4, 0.75, 0.5, 0.8, 0.35, 0.5][k];
        return '<rect class="' + cls + '" x="' + x + '" y="0" width="' + w + '" height="90" opacity="' + (op * dim) + '" filter="url(#' + n + '-bs)"/>' +
          (k % 4 === 1 ? '<rect class="a-white" x="' + (x + w / 2 - 0.15) + '" y="0" width="0.3" height="90" opacity=".85"/>' : "");
      }).join("");
    }
    var ART = {
      /* Grid: 세로로 내리는 빛줄기 */
      grid: function (n) {
        return '<ellipse class="a-p500" cx="82" cy="45" rx="34" ry="60" opacity=".55" filter="url(#' + n + '-bl)"/>' +
          streaks(n) +
          '<rect width="160" height="90" fill="url(#' + n + '-fade)"/>';
      },
      /* Card: 지평선에서 번지는 빛 */
      card: function (n) {
        return '<ellipse class="a-p500" cx="80" cy="54" rx="60" ry="22" opacity=".6" filter="url(#' + n + '-bl)"/>' +
          '<ellipse class="a-p300" cx="80" cy="53" rx="40" ry="9" opacity=".55" filter="url(#' + n + '-bm)"/>' +
          '<rect class="a-night" x="0" y="54" width="160" height="36" opacity=".55"/>' +
          '<rect x="0" y="52.6" width="160" height="1.4" fill="url(#' + n + '-line)" filter="url(#' + n + '-bs)"/>' +
          '<rect x="10" y="53" width="140" height="0.5" fill="url(#' + n + '-line)"/>' +
          '<ellipse class="a-white" cx="80" cy="53" rx="13" ry="2.6" opacity=".95" filter="url(#' + n + '-bm)"/>';
      },
      /* Screen: 흐르는 빛의 물결 */
      screen: function (n) {
        return '<ellipse class="a-p500" cx="72" cy="44" rx="44" ry="20" opacity=".5" filter="url(#' + n + '-bl)"/>' +
          '<path class="a-night" d="M-10 90 C 30 64, 58 42, 80 46 S 130 50, 170 14 L170 90 Z" opacity=".75"/>' +
          '<path class="a-p500" d="M-10 90 C 34 70, 62 50, 84 52 S 136 62, 170 30 L170 90 Z" opacity=".35" filter="url(#' + n + '-bs)"/>' +
          [
            ["M-10 72 C 30 52, 60 34, 80 42 S 128 58, 170 18", "a-s300", 1.6, 0.9],
            ["M-10 80 C 40 60, 68 46, 88 50 S 138 70, 170 36", "a-s500", 2.6, 0.7],
            ["M10 92 C 44 74, 62 52, 78 44 S 118 30, 170 52", "a-s300", 1, 0.6],
            ["M-10 62 C 26 48, 54 36, 74 40 S 120 46, 170 6", "a-swhite", 0.5, 0.7]
          ].map(function (d) {
            return '<path class="' + d[1] + '" d="' + d[0] + '" fill="none" stroke-width="' + d[2] + '" opacity="' + d[3] + '" filter="url(#' + n + '-bs)"/>';
          }).join("") +
          '<ellipse class="a-white" cx="72" cy="41" rx="10" ry="2.2" opacity=".9" filter="url(#' + n + '-bm)"/>' +
          '<circle class="a-white" cx="40" cy="58" r=".7" opacity=".9"/><circle class="a-white" cx="96" cy="49" r=".6" opacity=".8"/>' +
          '<circle class="a-white" cx="122" cy="40" r=".5" opacity=".7"/>';
      },
      /* Color: 한가운데 터지는 별빛 */
      color: function (n) {
        return '<circle class="a-p500" cx="80" cy="42" r="34" opacity=".4" filter="url(#' + n + '-bl)"/>' +
          '<path class="a-s500" d="M-10 96 Q 36 52, 80 64 Q 124 52, 170 96" fill="none" stroke-width="1.2" opacity=".55" filter="url(#' + n + '-bs)"/>' +
          '<path class="a-s300" d="M-10 104 Q 40 60, 80 70 Q 120 60, 170 104" fill="none" stroke-width=".8" opacity=".4" filter="url(#' + n + '-bs)"/>' +
          '<ellipse class="a-p300" cx="80" cy="42" rx="78" ry=".9" opacity=".85" filter="url(#' + n + '-bs)"/>' +
          '<ellipse class="a-p300" cx="80" cy="42" rx=".9" ry="46" opacity=".85" filter="url(#' + n + '-bs)"/>' +
          '<path class="a-white" d="M80 20 Q82 40 104 42 Q82 44 80 64 Q78 44 56 42 Q78 40 80 20 Z" opacity=".95" filter="url(#' + n + '-bxs)"/>' +
          '<circle class="a-white" cx="80" cy="42" r="6" opacity=".9" filter="url(#' + n + '-bm)"/>' +
          '<circle class="a-white" cx="34" cy="20" r=".5" opacity=".7"/><circle class="a-white" cx="128" cy="68" r=".6" opacity=".6"/>';
      }
    };
    function thumb(id) {
      var n = "rk-art-" + (++artUid);
      var box = el("span", { class: "rootkit-kcard-img", "aria-hidden": "true" });
      box.innerHTML =
        '<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice"><defs>' +
        '<linearGradient id="' + n + '-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="a-stop-top"/><stop offset="1" class="a-stop-night"/></linearGradient>' +
        '<linearGradient id="' + n + '-fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".7" class="a-stop-night" stop-opacity="0"/><stop offset="1" class="a-stop-night" stop-opacity=".9"/></linearGradient>' +
        '<linearGradient id="' + n + '-line" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="a-stop-p500" stop-opacity="0"/><stop offset=".5" class="a-stop-white"/><stop offset="1" class="a-stop-p500" stop-opacity="0"/></linearGradient>' +
        '<filter id="' + n + '-bxs" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation=".5"/></filter>' +
        '<filter id="' + n + '-bs" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.1"/></filter>' +
        '<filter id="' + n + '-bm" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>' +
        '<filter id="' + n + '-bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>' +
        '</defs><rect width="160" height="90" fill="url(#' + n + '-bg)"/>' + (ART[id] ? ART[id](n) : "") + "</svg>";
      return box;
    }

    function makeCard(p, tag) {
      var btn = el("span", { class: "kit-btn", "aria-hidden": "true", text: H.cardAction });
      var node = el(tag, { class: "kit-card rootkit-kcard" }, [
        el("span", { class: "kit-badge", text: p.cat }),
        el("span", { class: "kit-t-h3 rootkit-kcard-title", text: p.title }),
        el("span", { class: "kit-t-body-m rootkit-kcard-sub", text: p.desc }),
        thumb(p.id),
        btn
      ]);
      return { el: node, btn: btn, data: p };
    }
    function itemById(id) {
      for (var i = 0; i < H.items.length; i++) if (H.items[i].id === id) return H.items[i];
      return H.items[0];
    }

    /* 02 미리보기: Card 규칙 카드 + 아래 "다음 카드 자리" (눌러서 03으로) */
    var previewCard = makeCard(itemById("card"), "article");
    previewCard.el.classList.add("rootkit-preview-card");
    previewCard.el.setAttribute("aria-label", "미리보기 카드");
    var nextSlot = el("button", { type: "button", class: "rootkit-next-slot rootkit-cta", "aria-label": "이 카드로 화면 만들기 (Screen 단계로)" }, [
      el("span", { class: "rootkit-cta-icon", "aria-hidden": "true", text: "+" })
    ]);
    nextSlot.addEventListener("click", function () { requestStep(2); });
    previewSlot.appendChild(el("div", { class: "rootkit-preview-stack" }, [previewCard.el, nextSlot]));

    /* ────────────────────────────────────────────
     * 휴대폰 목업: 01 와이어 / 03·04 홈 화면
     * ──────────────────────────────────────────── */
    var phoneBox = stage.querySelector("[data-phone]");
    var screen = el("div", { class: "rootkit-phone-screen" });
    phoneBox.appendChild(screen);

    /* 03 → 04: 휴대폰 옆 재생 버튼 */
    var playBtn = el("button", { type: "button", class: "rootkit-play rootkit-cta", "aria-label": "눌러 보는 프로토타입으로 (Prototype 단계로)" }, [
      el("span", { class: "rootkit-play-icon", "aria-hidden": "true" })
    ]);
    playBtn.addEventListener("click", function () { requestStep(3); });
    phoneFit.appendChild(playBtn);

    var status = el("div", { class: "rootkit-phone-status", "aria-hidden": "true" }, [
      el("span", { text: "9:41" }),
      el("span", { class: "rootkit-phone-status-icons" }, [el("i"), el("i"), el("i")])
    ]);
    var scroll = el("div", { class: "rootkit-phone-scroll" });
    var homeEl = el("div", { class: "rootkit-home" });
    scroll.appendChild(homeEl);

    /* 그리드 겹쳐 보기: 열 6개를 그려 두고 4열이면 뒤 2개를 숨깁니다 */
    var overlay = el("div", { class: "rootkit-grid-overlay", "aria-hidden": "true" },
      [1, 2, 3, 4, 5, 6].map(function () { return el("span"); }));

    /* 01 와이어: 카드 자리 하나만 눌러서 다음 단계로 */
    function wire(cls, text) { return el("span", { class: "rootkit-wire-block " + cls, "aria-hidden": "true", text: text || "" }); }
    var wireCta = el("button", { type: "button", class: "rootkit-wire-block is-card rootkit-wire-cta rootkit-cta", "aria-label": "카드 만들기 (Card 단계로)" }, [
      el("span", { class: "rootkit-cta-icon", "aria-hidden": "true", text: "+" })
    ]);
    wireCta.addEventListener("click", function () { requestStep(1); });
    var wireEl = el("div", { class: "rootkit-home-grid rootkit-wire" }, [
      wire("is-bar", "App bar"),
      wire("is-title", "Title"),
      wire("is-search", "Search")
    ].concat([1, 2, 3, 4, 5, 6].map(function (n) { return wire("is-col", String(n)); }))
      .concat([wireCta, wire("is-card", "Card"), wire("is-card", "Card")]));

    /* 03·04 홈 화면: ROOTKIT 가이드 앱 */
    var search = el("input", { class: "kit-input", type: "search", placeholder: H.searchPlaceholder, "aria-label": H.searchPlaceholder });
    var chipEls = H.categories.map(function (c) {
      var b = el("button", { type: "button", class: "kit-chip", "aria-pressed": String(c === home.cat), text: c });
      b.addEventListener("click", function () { home.cat = c; applyFilter(); });
      return b;
    });
    var countEl = el("span", { class: "kit-t-caption rootkit-home-count" });
    var allBtn = el("button", { type: "button", class: "kit-btn kit-btn--text kit-btn--s", text: "전체 보기" });
    allBtn.addEventListener("click", function () { home.cat = H.categories[0]; home.query = ""; search.value = ""; applyFilter(); });

    var cardEls = H.items.map(function (p) {
      var c = makeCard(p, "button");
      c.el.type = "button";
      c.el.classList.add("rootkit-home-card");
      c.el.setAttribute("aria-label", p.title + " 규칙 자세히 보기");
      c.el.addEventListener("click", function () { openSheet(c); });
      return c;
    });
    var cardsBox = el("div", { class: "rootkit-home-cards" });
    var emptyEl = el("p", { class: "kit-t-caption rootkit-home-empty", text: H.empty });
    emptyEl.hidden = true;

    function lines(text) {
      var parts = text.split("\n");
      return [parts[0], el("br"), parts[1] || ""];
    }
    var helloEl = el("div", { class: "rootkit-home-hello" }, [
      el("p", { class: "kit-t-caption rootkit-kit-sub", text: H.greeting }),
      el("p", { class: "kit-t-h2 rootkit-home-title" }, lines(H.title))
    ]);
    var bannerEl = el("div", { class: "rootkit-home-banner" }, [
      el("span", { class: "rootkit-home-banner-eyebrow", text: H.banner.eyebrow }),
      el("span", { class: "rootkit-home-banner-title" }, lines(H.banner.title)),
      el("span", { class: "rootkit-home-banner-art", "aria-hidden": "true" }, [el("i"), el("i"), el("i")])
    ]);
    var secEl = el("div", { class: "rootkit-home-sec" }, [
      el("p", { class: "rootkit-home-sec-title" }, [H.sectionTitle + " ", countEl]),
      allBtn
    ]);
    var contentEl = el("div", { class: "rootkit-home-grid rootkit-home-content" }, [
      el("div", { class: "rootkit-home-appbar" }, [
        el("span", { class: "rootkit-home-logo", text: "ROOTKIT" }),
        el("span", { class: "kit-avatar", "aria-hidden": "true", text: "R" })
      ]),
      helloEl,
      bannerEl,
      search,
      el("div", { class: "rootkit-home-chips", role: "group", "aria-label": "카테고리" }, chipEls),
      secEl,
      cardsBox,
      emptyEl
    ]);

    homeEl.appendChild(wireEl);
    homeEl.appendChild(contentEl);
    homeEl.appendChild(overlay);

    var tabbar = el("nav", { class: "kit-tabbar", "aria-label": "앱 메뉴" }, H.tabs.map(function (t, i) {
      var b = el("button", { type: "button", "aria-current": i === 0 ? "page" : null }, [
        el("span", { class: "kit-tabbar-icon", "aria-hidden": "true" }),
        t
      ]);
      b.addEventListener("click", function () {
        tabbar.querySelectorAll("button").forEach(function (x) { x.removeAttribute("aria-current"); });
        b.setAttribute("aria-current", "page");
        if (i !== 0) toast("예시는 홈 화면만 준비돼 있어요.");
      });
      return b;
    }));
    var fab = el("button", { type: "button", class: "kit-fab", "aria-label": "새 규칙 만들기" }, [el("span", { "aria-hidden": "true", text: "+" })]);
    fab.addEventListener("click", function () { toast("새 규칙은 실제 프로젝트에서 함께 만들어요."); });

    var scrim = el("div", { class: "kit-scrim" });
    scrim.hidden = true;
    var sheet = el("div", { class: "kit-sheet", role: "dialog", "aria-modal": "true", "aria-labelledby": "rootkit-sheet-title", tabindex: "-1" });
    sheet.hidden = true;
    var toastEl = el("div", { class: "kit-toast", role: "status", "aria-live": "polite" });

    [status, scroll, tabbar, fab, scrim, sheet, toastEl].forEach(function (n) { screen.appendChild(n); });

    cardEls.forEach(function (c) { cardsBox.appendChild(c.el); });

    function applyFilter() {
      var q = home.query.trim().toLowerCase();
      var shown = 0;
      chipEls.forEach(function (c) { c.setAttribute("aria-pressed", String(c.textContent === home.cat)); });
      cardEls.forEach(function (c) {
        var ok = (home.cat === H.categories[0] || c.data.cat === home.cat) &&
          (!q || (c.data.title + c.data.desc).toLowerCase().indexOf(q) >= 0);
        c.el.hidden = !ok;
        if (ok) shown++;
      });
      countEl.textContent = String(shown);
      emptyEl.hidden = shown > 0;
    }
    search.addEventListener("input", function () { home.query = search.value; applyFilter(); });

    var toastTimer = null;
    function toast(text) {
      toastEl.textContent = text;
      toastEl.classList.add("is-on");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, 1800);
    }

    /* ── 지금 값으로 적은 규칙 (시트 · 설명 꼬리표가 같이 씀) ── */
    function spanOf() {
      var cols = Number(S.cols);
      return S.layout === "scroll" ? cols - 1 : cols;
    }
    function rules() {
      var size = find(KIT.sizes, S.size);
      var radius = find(KIT.radii, S.radius);
      return {
        grid: S.cols + " col · margin " + S.margin + " · gutter " + S.gutter,
        card: find(KIT.types, S.type).label + " · " + size.label + " · " + radius.label + " · " +
          find(KIT.buttonWidths, S.buttonWidth).label + " · " + find(KIT.aligns, S.align).label,
        spacing: "padding " + S.cardPadding + " · gap " + S.gap,
        screen: find(KIT.layouts, S.layout).label + " · " + find(KIT.headers, S.header).label + " · " + find(KIT.navs, S.nav).label,
        color: find(KIT.themes, S.theme).label
      };
    }

    /* ── 04 상세 시트: 누른 규칙 카드 하나를 "고른 값 · 장점 · 이럴 때 좋아요"로 ── */
    /* 문구는 고른 값에 따라 바뀝니다 (초기안 — 여기서 고칩니다) */
    var WHY = {
      grid: {
        no: "01", name: "Grid",
        benefit: "열과 간격을 먼저 정해 두면 어떤 요소를 놓아도 줄이 맞고, 화면이 늘어나도 흐트러지지 않아요.",
        value: function (r) { return r.grid; },
        when: function () {
          return [{
            "4": "4열은 휴대폰처럼 좁은 화면에서 큰 덩어리를 단순하게 나눌 때 좋아요.",
            "6": "6열은 작은 요소를 촘촘하게 나란히 놓아야 하는 화면에 좋아요."
          }[S.cols], S.margin >= 20
            ? "Margin " + S.margin + "은 화면 가장자리에 여유를 두어 읽기 편한 화면에 좋아요."
            : "Margin " + S.margin + "은 좁은 화면에 내용을 넉넉히 담아야 할 때 좋아요."];
        }
      },
      card: {
        no: "02", name: "Card",
        benefit: "카드 하나의 규칙을 정하면 목록의 모든 카드가 같은 모양으로 만들어져, 새 카드를 더해도 따로 그릴 필요가 없어요.",
        value: function (r) { return r.card + " · " + r.spacing; },
        when: function () {
          return [
            { filled: "Filled 버튼은 카드마다 꼭 눌러야 할 행동이 하나일 때 좋아요.",
              outlined: "Outlined 버튼은 카드가 여러 장 나란히 있을 때 시선을 덜 흩어 놓아요.",
              text: "Text 버튼은 내용이 주인공이고 버튼은 거드는 역할일 때 좋아요." }[S.type],
            { left: "왼쪽 정렬은 글이 길거나 목록을 훑어 읽는 화면에 좋아요.",
              center: "가운데 정렬은 짧은 문구 하나를 또렷하게 보여 줄 때 좋아요." }[S.align],
            { fill: "Fill 버튼은 누르는 영역이 넓어 휴대폰에서 주 행동에 좋아요.",
              fixed: "Fixed 버튼은 카드마다 문구 길이가 달라도 버튼 크기를 맞춰 줘요.",
              hug: "Hug 버튼은 문구만큼만 차지해 카드 안이 가볍게 보여요." }[S.buttonWidth]
          ];
        }
      },
      screen: {
        no: "03", name: "Screen",
        benefit: "같은 카드를 배열과 틀만 바꿔 쓰니, 화면 목적에 맞춰 구성을 빠르게 바꿔 볼 수 있어요.",
        value: function (r) { return r.screen; },
        when: function () {
          return [
            { list: "리스트는 카드 내용을 하나씩 자세히 읽어야 하는 화면에 좋아요.",
              scroll: "가로 스크롤은 여러 항목을 가볍게 넘겨 보며 고르는 화면에 좋아요. 세로 공간도 아껴요." }[S.layout],
            { greeting: "인사말은 사용자에게 말을 걸며 시작하는 홈에 좋아요.",
              banner: "배너는 이번 소식이나 이벤트를 가장 먼저 알려야 할 때 좋아요.",
              compact: "간결한 상단은 자주 쓰는 사람이 바로 내용으로 들어가야 할 때 좋아요." }[S.header],
            { tabbar: "탭바는 자주 오가는 화면이 3–5개일 때 좋아요.",
              fab: "플로팅 버튼은 '새로 만들기'처럼 주 행동이 분명한 화면에 좋아요." }[S.nav]
          ];
        }
      },
      color: {
        no: "02", name: "Color",
        benefit: "색을 토큰으로 묶어 두면 테마 하나만 바꿔도 카드, 버튼, 배지가 한 번에 바뀌어요. 아래에서 바로 바꿔 보세요.",
        value: function (r) { return r.color; },
        when: function () {
          return [{
            violet: "Violet은 차분하고 믿음직해야 하는 서비스에 잘 어울려요.",
            ocean: "Ocean은 정보가 많은 서비스에서 시원하고 또렷하게 보여요.",
            forest: "Forest는 건강·환경처럼 안정감이 필요한 서비스에 좋아요.",
            ember: "Ember는 행동을 이끌어야 하는 커머스·이벤트 화면에 좋아요."
          }[S.theme]];
        }
      }
    };
    var ORDER = ["grid", "card", "screen", "color"];

    var lastFocus = null;
    var closeTimer = null;
    var sheetId = null;
    var sheetRefs = null;

    function buildSheet(id) {
      sheetId = id;
      var w = WHY[id];
      sheet.textContent = "";
      var value = el("p", { class: "rootkit-sheet-value" });
      var when = el("ul", { class: "rootkit-sheet-when" });
      var themeChips = [];
      var closeBtn = el("button", { type: "button", text: "닫기" });
      closeBtn.addEventListener("click", closeSheet);
      var nextId = ORDER[(ORDER.indexOf(id) + 1) % ORDER.length];
      var nextBtnIn = el("button", { type: "button", class: "kit-btn kit-btn--text kit-btn--s" }, [
        "다음 규칙 · " + WHY[nextId].name + " ",
        el("span", { "aria-hidden": "true", text: "→" })
      ]);
      nextBtnIn.addEventListener("click", function () {
        buildSheet(nextId);
        sheet.scrollTop = 0;
        sheet.focus({ preventScroll: true });
      });

      var parts = [
        el("span", { class: "kit-sheet-handle", "aria-hidden": "true" }),
        el("div", { class: "rootkit-sheet-head" }, [
          el("span", { class: "rootkit-sheet-no", text: "STEP " + w.no }),
          el("h4", { class: "kit-t-h2 rootkit-sheet-title", id: "rootkit-sheet-title", text: w.name })
        ]),
        el("p", { class: "rootkit-sheet-label", text: "고른 값" }),
        value,
        el("p", { class: "rootkit-sheet-label", text: "장점" }),
        el("p", { class: "rootkit-sheet-text", text: w.benefit }),
        el("p", { class: "rootkit-sheet-label", text: "이럴 때 좋아요" }),
        when
      ];
      if (id === "color") {
        themeChips = KIT.themes.map(function (t) {
          var b = el("button", { type: "button", class: "kit-chip rootkit-sheet-theme", "aria-pressed": "false", "data-value": t.id }, [
            el("span", { class: "rootkit-theme-dot rootkit-kit", "data-kit-theme": t.id, "aria-hidden": "true" }),
            t.label
          ]);
          b.addEventListener("click", function () { set("theme", t.id); });
          return b;
        });
        parts.push(el("p", { class: "rootkit-sheet-label", id: "rootkit-sheet-try-label", text: "바로 바꿔 보기" }));
        parts.push(el("div", { class: "rootkit-sheet-themes", role: "group", "aria-labelledby": "rootkit-sheet-try-label" }, themeChips));
      }
      parts.push(el("div", { class: "rootkit-sheet-actions" }, [nextBtnIn, closeBtn]));
      parts.forEach(function (n) { sheet.appendChild(n); });
      sheetRefs = { value: value, when: when, themeChips: themeChips, close: closeBtn };
      syncSheet();
    }

    function syncSheet() {
      if (sheet.hidden || !sheetRefs) return;
      var w = WHY[sheetId];
      sheetRefs.value.textContent = w.value(rules());
      sheetRefs.when.textContent = "";
      w.when().forEach(function (t) { sheetRefs.when.appendChild(el("li", { text: t })); });
      sheetRefs.themeChips.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-value") === S.theme)); });
      sheetRefs.close.className = buttonClasses(S.type, false);
      sheetRefs.close.style.setProperty("--btn-px", S.buttonPadding + "px");
    }

    function openSheet(c) {
      lastFocus = c.el;
      beckoned = true;
      cardEls.forEach(function (x) { x.el.classList.remove("rootkit-beckon"); });
      clearTimeout(closeTimer);
      scrim.hidden = false;
      sheet.hidden = false;
      buildSheet(c.data.id);
      sheet.scrollTop = 0;
      void sheet.offsetHeight; /* 숨김을 푼 뒤 한 번 그려야 올라오는 움직임이 보입니다 */
      screen.classList.add("is-sheet-open");
      sheet.focus({ preventScroll: true });
    }
    function closeSheet() {
      if (sheet.hidden) return;
      screen.classList.remove("is-sheet-open");
      clearTimeout(closeTimer);
      closeTimer = setTimeout(function () { sheet.hidden = true; scrim.hidden = true; }, 400);
      if (lastFocus && step === PROTO) lastFocus.focus({ preventScroll: true });
    }
    scrim.addEventListener("click", closeSheet);
    screen.addEventListener("keydown", function (e) {
      if (sheet.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); closeSheet(); return; }
      if (e.key !== "Tab") return;
      var f = sheet.querySelectorAll("button");
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    applyFilter();

    /* ── 한 화면에 들어오게: 미리보기 높이에 맞춰 목업 크기 조절 ── */
    function fitPhone() {
      if (matchMedia("(max-width: 760px)").matches || viewPhone.hidden) {
        phoneFit.style.zoom = "";
        return;
      }
      var avail = viewPhone.clientHeight;
      /* 태블릿 폭에서는 04 타이틀이 휴대폰 위로 올라가므로 그만큼 뺌 */
      if (!protoHead.hidden && matchMedia("(max-width: 1050px)").matches) avail -= protoHead.offsetHeight + 16;
      var z = Math.max(0.5, Math.min(1, avail / PHONE_H));
      phoneFit.style.zoom = String(Math.floor(z * 100) / 100);
    }
    if (window.ResizeObserver) new ResizeObserver(fitPhone).observe(stage);
    else window.addEventListener("resize", fitPhone);

    /* ── 값 바꾸기 · 단계 옮기기 ── */
    function set(key, value) {
      if (S[key] === value) return;
      S[key] = value;
      /* 크기를 바꾸면 버튼 Padding이 그 크기의 기본값으로 옮겨 갑니다 */
      if (key === "size") S.buttonPadding = find(KIT.sizes, value).paddingX;
      noteChange();
      render();
    }

    var protoScrollTimer = null;
    function go(i, inTransition) {
      if (i === step) return;
      if (step === PROTO) closeSheet();
      clearTimeout(ctaTimer); /* 기다리던 신호는 그 단계를 떠나면 취소 */
      step = i;
      render();
      armCta(CTA_IDLE); /* 새 단계: 아무것도 안 바꾸면 6초 뒤 신호 */
      var top = tool.getBoundingClientRect().top;
      if (top < 0 && !inTransition) tool.scrollIntoView({ behavior: smooth(), block: "start" });
      /* 04에 들어오면 휴대폰 안을 카드가 보이는 곳까지 내려 줍니다 */
      clearTimeout(protoScrollTimer);
      if (step === PROTO) {
        protoScrollTimer = setTimeout(function () { scroll.scrollTo({ top: Math.max(0, secEl.offsetTop - 12), behavior: smooth() }); }, 250);
      } else {
        scroll.scrollTop = 0;
      }
    }

    /* ────────────────────────────────────────────
     * 단계 전환 연출 (+·▶ 자리나 Next로 앞으로 한 칸 갈 때만. 스텝바 이동·동작 줄이기는 바로 바뀜)
     *  공통   조작 패널이 접히며 모든 일이 미리보기 가운데에서 일어나고, 끝나면 패널이 다시 펼쳐짐
     *  01→02  눌린 카드 자리만 남고 나머지는 사라짐 → 그 자리가 02의 카드로 커짐
     *  02→03  만든 카드만 남고 나머지는 사라짐 → 카드가 휴대폰 속 자기 자리로 들어가고 나머지 카드가 채워짐
     *  03→04  패널이 접히며 휴대폰이 가운데로 → 새 자리로 옮겨 가고 타이틀이 올라옴
     * 전환 중에는 다른 이동을 받지 않습니다 (겹쳐 실행되지 않게).
     * ──────────────────────────────────────────── */
    var busy = false;
    var EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)"; /* tokens.css --ease-out 과 같은 곡선 */
    var stageTop = tabsBox.parentNode;

    function anim(node, frames, opts) {
      return node.animate(frames, Object.assign({ easing: EASE, fill: "both" }, opts)).finished;
    }
    function fadeTo(nodes, to, ms, delay) {
      return Promise.all(nodes.map(function (n) {
        return anim(n, [{ opacity: getComputedStyle(n).opacity }, { opacity: to }], { duration: ms, delay: delay || 0 });
      }));
    }
    function clearAnims(nodes) {
      nodes.forEach(function (n) { n.getAnimations().forEach(function (a) { a.cancel(); }); });
    }
    function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function kitColor(name) { return getComputedStyle(stage).getPropertyValue(name).trim(); }

    /* 화면에 고정된 "대역": 전환하는 동안 주인공 자리를 대신 맡습니다 */
    function ghost(rect, child) {
      var g = el("div", { class: "rootkit-double rootkit-kit", "data-kit-theme": S.theme, "aria-hidden": "true" });
      g.style.left = rect.left + "px";
      g.style.top = rect.top + "px";
      g.style.width = rect.width + "px";
      g.style.height = rect.height + "px";
      if (child) g.appendChild(child);
      document.querySelector(".rootkit").appendChild(g);
      return g;
    }
    /* 카드 복제: 안의 SVG id가 원본과 겹치지 않게 바꿈 (원본이 숨으면 그림이 깨지므로) */
    function cloneCard(node) {
      var wrap = document.createElement("div");
      wrap.innerHTML = node.outerHTML.replace(/rk-art-\d+/g, "rk-art-ghost");
      var c = wrap.firstChild;
      c.removeAttribute("id");
      c.style.width = "100%";
      c.style.margin = "0";
      return c;
    }

    /* 가운데로 모으기: 조작 패널이 접히며 미리보기가 전체 폭이 됨 → 전환은 가운데에서 →
     * 끝나면 패널이 다시 펼쳐지며 결과가 옆 자리로 옮겨 감 (좁은 화면에서는 생략) */
    var FOCUS_MS = 420; /* rootkit.css의 접힘 전환(--motion-slow)보다 살짝 길게 */
    function narrow() { return matchMedia("(max-width: 760px)").matches; }
    function focusIn() {
      if (narrow()) return fadeTo([controls], 0, 200);
      tool.classList.add("is-focus");
      return wait(FOCUS_MS);
    }
    function focusOut() {
      if (narrow()) { clearAnims([controls]); return Promise.resolve(); }
      tool.classList.remove("is-focus");
      return wait(FOCUS_MS);
    }

    /* 01 → 02 */
    function toCard() {
      return Promise.all([focusIn(), fadeTo([stageTop], 0, 200)]).then(function () {
        /* 패널이 접힌 뒤 가운데로 온 카드 자리에서 시작 */
        var src = wireCta.getBoundingClientRect();
        var g = ghost(src);
        g.classList.add("is-slot");
        var surface = kitColor("--kit-surface");
        var border = kitColor("--kit-border");
        return fadeTo([viewPhone], 0, 200).then(function () {
          viewCard.style.opacity = "0";
          go(1, true);
          clearAnims([viewPhone]);
          var dst = previewCard.el.getBoundingClientRect();
          /* 대역 안에 완성된 카드를 미리 앉혀 두고, 자라는 후반부터 안의 요소가 위에서부터
           * 하나씩 밀려 올라오며 채워짐 (배지 → 타이틀 → 서브타이틀 → 이미지 → 버튼).
           * 간격은 뒤로 갈수록 짧게: 물결처럼 이어지게 */
          var fill = cloneCard(previewCard.el);
          fill.classList.add("rootkit-double-fill");
          fill.style.width = dst.width + "px";
          fill.style.opacity = "1";
          g.appendChild(fill);
          var parts = Array.prototype.slice.call(fill.children);
          var starts = [280, 340, 390, 430, 470];
          parts.forEach(function (p) { p.style.opacity = "0"; });
          return Promise.all([
            anim(g, [
              { left: src.left + "px", top: src.top + "px", width: src.width + "px", height: src.height + "px" },
              { left: dst.left + "px", top: dst.top + "px", width: dst.width + "px", height: dst.height + "px",
                borderRadius: "16px", backgroundColor: surface, borderColor: border }
            ], { duration: 520 })
          ].concat(parts.map(function (p, k) {
            return anim(p, [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }],
              { duration: 340, delay: starts[k] || starts[starts.length - 1] });
          })));
        }).then(function () {
          nextSlot.style.opacity = "0";
          viewCard.style.opacity = "";
          return Promise.all([fadeTo([g], 0, 200), fadeTo([stageTop, nextSlot], 1, 240, 40)]);
        }).then(function () {
          g.remove();
          return focusOut();
        }).then(function () {
          nextSlot.style.opacity = "";
          clearAnims([stageTop, viewCard, nextSlot]);
        });
      });
    }

    /* 02 → 03 */
    function toScreen() {
      return Promise.all([focusIn(), fadeTo([stageTop, nextSlot], 0, 200)]).then(function () {
        var src = previewCard.el.getBoundingClientRect();
        var g = ghost(src, cloneCard(previewCard.el));
        g.style.height = "auto";
        previewCard.el.style.opacity = "0";
        viewPhone.style.opacity = "0";
        go(2, true);
        /* 만든 카드(Card 규칙 카드)의 자기 자리로: 그 자리가 휴대폰 화면에 보이게 스크롤 */
        var target = cardEls[1].el;
        scroll.scrollTop = Math.max(0, target.offsetTop - 12);
        if (S.layout === "scroll") cardsBox.scrollLeft = target.offsetLeft - cardsBox.offsetLeft - S.margin;
        target.style.opacity = "0";
        cardEls.forEach(function (c) { if (c.el !== target) c.el.style.opacity = "0"; });
        var dst = target.getBoundingClientRect();
        var s = dst.width / src.width;
        viewPhone.style.opacity = "";
        return Promise.all([
          anim(viewPhone, [{ opacity: 0, transform: "scale(0.97)" }, { opacity: 1, transform: "none" }], { duration: 360 }),
          anim(g, [
            { transform: "none" },
            { transform: "translate(" + (dst.left - src.left) + "px," + (dst.top - src.top) + "px) scale(" + s + ")" }
          ], { duration: 600, delay: 120 })
        ]).then(function () {
          /* 착지와 동시에: 대역↔진짜 카드 맞바꿈 + 나머지 카드 채우기
           * 카드 하나의 규칙으로 목록 전체가 만들어지는 장면. 만든 카드에 가까운 카드부터
           * (간격은 뒤로 갈수록 짧게), 만든 카드 쪽에서 밀려 나오듯. 가로 스크롤이면 옆에서 */
          var at = 1;
          var rest = cardEls.filter(function (c) { return c.el !== target; })
            .sort(function (a, b) { return Math.abs(cardEls.indexOf(a) - at) - Math.abs(cardEls.indexOf(b) - at); });
          var gaps = [60, 140, 200];
          var axis = S.layout === "scroll" ? "X" : "Y";
          return Promise.all([
            fadeTo([target], 1, 180),
            fadeTo([g], 0, 180),
            fadeTo([stageTop], 1, 240, 60)
          ].concat(rest.map(function (c, k) {
            var dir = cardEls.indexOf(c) < at ? 1 : -1;
            return anim(c.el, [
              { opacity: 0, transform: "translate" + axis + "(" + (dir * 18) + "px) scale(0.96)" },
              { opacity: 1, transform: "none" }
            ], { duration: 380, delay: gaps[k] || 0 });
          }))).then(function () {
            g.remove();
            previewCard.el.style.opacity = "";
            target.style.opacity = "";
            rest.forEach(function (c) { c.el.style.opacity = ""; });
            clearAnims([stageTop, nextSlot, viewPhone, target].concat(rest.map(function (c) { return c.el; })));
            /* 패널이 다시 펼쳐지며 휴대폰이 옆 자리로, 그리고 홈 화면 맨 위로 천천히 */
            return focusOut();
          });
        }).then(function () {
          if (step !== 2) return;
          scroll.scrollTo({ top: 0, behavior: smooth() });
          cardsBox.scrollTo({ left: 0, behavior: smooth() });
        });
      });
    }

    /* 03 → 04: 패널이 접히며 휴대폰이 가운데로 → 그대로 마지막 자리로, 타이틀이 올라옴 (패널은 돌아오지 않음) */
    function toProto() {
      var heads = Array.prototype.slice.call(protoHead.children);
      return Promise.all([focusIn(), fadeTo([playBtn], 0, 160)]).then(function () {
        var before = phoneFit.getBoundingClientRect();
        go(3, true);
        tool.classList.remove("is-focus"); /* 04는 패널이 없는 배치라 바로 풀어도 움직이지 않음 */
        clearAnims([controls, playBtn]);
        var after = phoneFit.getBoundingClientRect();
        var s = before.width / after.width;
        return Promise.all([
          anim(phoneFit, [
            { transformOrigin: "top left", transform: "translate(" + (before.left - after.left) + "px," + (before.top - after.top) + "px) scale(" + s + ")" },
            { transformOrigin: "top left", transform: "none" }
          ], { duration: 460 })
        ].concat(heads.map(function (h, k) {
          /* 타이틀 묶음: 위에서부터 물결처럼 (간격은 뒤로 갈수록 짧게) */
          return anim(h, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }],
            { duration: 420, delay: 160 + [0, 70, 120, 160][k] });
        })));
      }).then(function () {
        clearAnims([phoneFit].concat(heads));
      });
    }

    function requestStep(i) {
      if (busy || i === step) return;
      var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      var run = i === step + 1 && !reduced ? [toCard, toScreen, toProto][step] : null;
      if (!run) { go(i); return; }
      busy = true;
      /* 전환 전에 Playground가 화면에 다 보이게 (움직이는 동안 페이지가 스크롤되지 않게) */
      var headerH = parseFloat(getComputedStyle(tool).scrollMarginTop) || 0;
      if (tool.getBoundingClientRect().top < headerH - 16) tool.scrollIntoView({ block: "start" });
      run().catch(function () {}).then(function () { busy = false; });
    }

    function buttonClasses(type, withState) {
      var cls = ["kit-btn", "kit-btn--" + type, "kit-btn--" + S.size];
      if (S.radius === "sharp") cls.push("kit-btn--sharp");
      if (S.radius === "pill") cls.push("kit-btn--pill");
      if (withState && S.state !== "default") cls.push("is-" + S.state);
      return cls.join(" ");
    }

    function styleCard(c, withState) {
      c.el.style.setProperty("--card-p", S.cardPadding + "px");
      c.el.style.setProperty("--card-gap", S.gap + "px");
      c.el.setAttribute("data-align", S.align);
      c.btn.className = buttonClasses(S.type, withState) + " rootkit-kcard-btn rootkit-kcard-btn--" + S.buttonWidth;
      c.btn.style.setProperty("--btn-px", S.buttonPadding + "px");
      c.btn.style.setProperty("--btn-fixed", KIT.buttonFixedWidth + "px");
    }

    /* 단계마다 맡은 값 (Reset이 이 단계 것만 되돌릴 때 씀) */
    var STEP_KEYS = [
      ["cols", "margin", "gutter"],
      ["theme", "align", "cardPadding", "gap", "type", "size", "radius", "buttonWidth", "buttonPadding", "state"],
      ["layout", "header", "nav"],
      []
    ];


    function render() {
      var isProto = step === PROTO;

      /* 컬러 테마: 키트 견본 전체(미리보기·휴대폰)에 같이 적용 */
      kitNodes.forEach(function (n) { n.setAttribute("data-kit-theme", S.theme); });

      /* 단계 탭 · 패널 · 보기 */
      if (step > visited) visited = step;
      tabs.forEach(function (t, i) {
        var state = i === step ? "current" : i <= visited ? "done" : "todo";
        t.parentNode.setAttribute("data-state", state);
        if (state === "current") t.setAttribute("aria-current", "step");
        else t.removeAttribute("aria-current");
        t.querySelector("[data-state-text]").textContent = ", " + STATE_LABEL[state];
      });
      panel.setAttribute("aria-labelledby", tabs[step].id);
      panels.forEach(function (p, i) { p.hidden = i !== step; });
      stage.classList.toggle("is-cta-ready", !!ctaReady[step]);
      controlsTitle.textContent = pad2(step + 1) + " " + STEPS[step].name + " 설정";
      tool.classList.toggle("is-proto", isProto);
      controls.hidden = isProto;
      viewCard.hidden = step !== 1;
      viewPhone.hidden = step === 1;
      protoHead.hidden = !isProto;
      playBtn.hidden = step !== 2;

      /* 02 Card: 상태까지 보여 줌 */
      styleCard(previewCard, true);

      /* 휴대폰: 01의 그리드 + 02의 카드 + 03의 배열·상단·하단 */
      screen.style.setProperty("--g-cols", S.cols);
      screen.style.setProperty("--g-margin", S.margin + "px");
      screen.style.setProperty("--g-gutter", S.gutter + "px");
      screen.setAttribute("data-cols", S.cols);
      screen.setAttribute("data-layout", S.layout);
      screen.setAttribute("data-mode", step === 0 ? "wire" : "home");
      helloEl.hidden = S.header !== "greeting";
      bannerEl.hidden = S.header !== "banner";
      tabbar.hidden = S.nav !== "tabbar";
      fab.hidden = S.nav !== "fab" || step === 0;
      overlay.classList.toggle("is-on", step === 0 || (step === 2 && gridView));
      gridViewSwitch.setAttribute("aria-checked", String(gridView));
      /* 03에서는 고른 상태를 그대로, 04에서는 실제로 누르는 대로 */
      cardEls.forEach(function (c, i) {
        styleCard(c, step === 2);
        c.el.classList.toggle("rootkit-beckon", isProto && !beckoned && i === 0);
      });

      /* 01에서는 강조된 카드 자리만, 04에서는 홈 화면 전체를 누를 수 있습니다 */
      contentEl.inert = !isProto;
      tabbar.inert = !isProto;
      fab.inert = !isProto;
      wireEl.inert = step !== 0;

      syncers.forEach(function (fn) { fn(); });
      syncSheet();

      /* 하단 버튼 */
      /* Reset은 지금 단계의 값만: 바뀐 게 없으면 잠금 */
      resetBtn.disabled = !STEP_KEYS[step].some(function (k) { return S[k] !== D[k]; }) && !(step === 2 && gridView);

      fitPhone();
    }

    nextBtn.addEventListener("click", function () { if (step < PROTO) requestStep(step + 1); });

    /* Restart (04): 값을 모두 기본으로 되돌리고 01 Grid부터 다시 */
    function restart() {
      resetState();
      visited = 0;
      ctaReady = {};
      clearTimeout(ctaTimer);
      gridView = false;
      beckoned = false;
      home.cat = H.categories[0];
      home.query = "";
      search.value = "";
      applyFilter();
      if (step === 0) render(); else go(0);
      tabs[0].focus({ preventScroll: true });
    }
    /* Reset: 지금 단계의 값만 기본으로 (단계는 그대로) */
    resetBtn.addEventListener("click", function () {
      STEP_KEYS[step].forEach(function (k) { S[k] = D[k]; });
      if (step === 2) gridView = false;
      render();
    });
    restartBtn.addEventListener("click", restart);

    /* 처음 Playground가 화면에 들어왔을 때부터 6초를 셉니다 (페이지를 연 순간이 아니라) */
    if (window.IntersectionObserver) {
      var seen = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        seen.disconnect();
        armCta(CTA_IDLE);
      }, { threshold: 0.4 });
      seen.observe(tool);
    } else {
      armCta(CTA_IDLE);
    }

    render(); /* 첫 그리기 */
  })();

  /* ────────────────────────────────────────────
   * 3. Essentials — 길게 스크롤하며 읽는 두 장면
   *    장면 1 (시간): 처음부터 vs RootKit. 기초가 줄고, 끝이 앞당겨지고, 경험 칸이 길어짐
   *    장면 2 (구성): RootKit의 네 겹이 아래부터 한 겹씩 쌓이고, 맨 위에 고객사의 서비스가 올라감
   *    장면이 화면에 붙어 있는 동안 스크롤한 만큼 단계가 바뀝니다.
   *    (초기안 — 문구는 TIME_SAY, LAYERS만 고칩니다)
   * ──────────────────────────────────────────── */
  (function () {
    var root = document.querySelector("[data-ess]");
    if (!root) return;

    var TIME_SAY = [
      "처음부터 시작하면,\n기초를 세우는 데 시간을 먼저 씁니다.",
      "RootKit에는 그 기초가 이미 쌓여 있습니다.\n첫날부터 서비스만의 경험을 만듭니다.",
      "그래서 더 빨리 열고,\n더 깊게 다듬습니다."
    ];
    /* 아래에서 위로 */
    var LAYERS = [
      { name: "기준",
        head: "어느 화면을 열어도\n품질이 고릅니다.",
        body: "누구나 읽기 쉽고 누르기 쉬운 화면의 기준이 맨 아래에 깔려 있습니다. 화면이 늘어나도 품질이 흔들리지 않습니다." },
      { name: "브랜드",
        head: "브랜드만 입히면,\n전체가 고객사의 얼굴이 됩니다.",
        body: "색과 글꼴, 말투를 한곳에서 바꾸는 구조입니다. 같은 틀 위에 있어도 서로 닮아 보이지 않습니다.",
        brands: true },
      { name: "부품",
        head: "디자인한 그대로\n만들어집니다.",
        body: "버튼, 입력, 카드처럼 자주 쓰는 부품을 디자인과 개발이 같은 모양으로 씁니다. 오픈 뒤 페이지를 늘릴 때도 같은 부품을 이어 씁니다." },
      { name: "화면 흐름",
        head: "놓치기 쉬운 화면까지\n처음부터 챙깁니다.",
        body: "가입, 검색, 결제처럼 어느 서비스에나 있는 흐름을 빈 화면과 오류 상황까지 함께 준비해 둡니다." },
      { name: "고객사의 서비스",
        head: "그 위에서,\n고객사만의 경험에 집중합니다.",
        body: "아래 네 겹이 받쳐 주는 만큼, 시간과 고민을 이 서비스에만 있는 경험에 씁니다.",
        top: true }
    ];

    var scenes = [];
    function scene(count, cls, children, onStage) {
      var sticky = el("div", { class: "rootkit-ess-sticky" }, children);
      var wrap = el("div", { class: "rootkit-ess-scene " + cls }, [sticky]);
      wrap.style.setProperty("--steps", count);
      scenes.push({ wrap: wrap, sticky: sticky, count: count, at: -1, set: onStage });
      return wrap;
    }
    function says(list, cls) {
      return list.map(function (t) { return el("p", { class: cls, text: t }); });
    }
    function activate(nodes, i) {
      nodes.forEach(function (n, k) { n.classList.toggle("is-on", k === i); });
    }

    /* ── 장면 1: 시간 ── */
    var timeSay = says(TIME_SAY, "rootkit-ess-say");
    function bar(kind, title, parts) {
      return el("div", { class: "rootkit-ess-bar rootkit-ess-bar--" + kind }, [
        el("p", { class: "rootkit-ess-bar-title", text: title }),
        el("div", { class: "rootkit-ess-track" }, parts)
      ]);
    }
    var timeGraphic = el("div", { class: "rootkit-ess-bars", "aria-hidden": "true" }, [
      bar("scratch", "처음부터 시작할 때", [
        el("span", { class: "rootkit-ess-seg rootkit-ess-base" }, [el("span", { text: "기초 다지기" })]),
        el("span", { class: "rootkit-ess-seg rootkit-ess-exp" }, [el("span", { text: "서비스만의 경험" })]),
        el("span", { class: "rootkit-ess-flag" }, [el("span", { text: "오픈" })])
      ]),
      bar("kit", "RootKit으로 시작할 때", [
        el("span", { class: "rootkit-ess-fast" }, [el("span", { text: "더 빨리 오픈" })]),
        el("span", { class: "rootkit-ess-seg rootkit-ess-base" }, [el("span", { text: "준비됨" })]),
        el("span", { class: "rootkit-ess-seg rootkit-ess-exp" }, [el("span", { text: "서비스만의 경험" })]),
        el("span", { class: "rootkit-ess-deep" }, [el("span", { text: "더 깊게" })]),
        el("span", { class: "rootkit-ess-flag" }, [el("span", { text: "오픈" })])
      ])
    ]);
    var timeScene = scene(TIME_SAY.length, "rootkit-ess-scene--time", [
      el("div", { class: "rootkit-ess-says" }, timeSay),
      timeGraphic
    ], function (i) {
      timeScene.setAttribute("data-stage", i);
      activate(timeSay, i);
    });

    /* ── 장면 2: 네 겹 ── */
    var plates = [];
    var tags = [];
    var stack = el("div", { class: "rootkit-ess-stack", "aria-hidden": "true" });
    LAYERS.forEach(function (L, k) {
      var plate = el("span", { class: "rootkit-ess-plate" + (L.top ? " is-top" : "") });
      var tag = el("span", { class: "rootkit-ess-tag", text: L.name });
      plate.style.setProperty("--k", k);
      tag.style.setProperty("--k", k);
      plates.push(plate);
      tags.push(tag);
      stack.appendChild(plate);
      stack.appendChild(tag);
    });

    function brands() {
      return el("div", { class: "rootkit-ess-brands", "aria-hidden": "true" },
        [["violet", "rk-r-sm"], ["ocean", "rk-r-pill"], ["ember", "rk-r-md"]].map(function (b) {
          return el("span", { class: "rootkit-ess-brand rootkit-kit " + b[1], "data-kit-theme": b[0] }, [
            el("span", { class: "rootkit-ess-brand-img" }),
            el("span", { class: "rootkit-ess-brand-line" }),
            el("span", { class: "rootkit-ess-brand-line is-short" }),
            el("span", { class: "rootkit-ess-brand-btn" })
          ]);
        }));
    }
    var layerTexts = LAYERS.map(function (L) {
      return el("div", { class: "rootkit-ess-layer-text" }, [
        el("p", { class: "rootkit-ess-layer-name", text: L.name }),
        el("h4", { class: "rootkit-ess-layer-head", text: L.head }),
        el("p", { class: "rootkit-ess-layer-body", text: L.body }),
        L.brands ? brands() : null
      ]);
    });
    var layerScene = scene(LAYERS.length, "rootkit-ess-scene--layers", [
      stack,
      el("div", { class: "rootkit-ess-layer-texts" }, layerTexts)
    ], function (i) {
      layerScene.setAttribute("data-stage", i);
      plates.forEach(function (p, k) {
        p.classList.toggle("is-built", k <= i);
        p.classList.toggle("is-on", k === i);
        tags[k].classList.toggle("is-built", k <= i);
        tags[k].classList.toggle("is-on", k === i);
      });
      activate(layerTexts, i);
    });

    root.appendChild(timeScene);
    root.appendChild(el("div", { class: "rootkit-ess-part" }, [
      el("h3", { class: "rootkit-ess-part-title", text: "RootKit은 네 겹으로 쌓여 있습니다." }),
      el("p", { class: "rootkit-ess-part-desc", text: "아래에서부터 한 겹씩 올려 보겠습니다." })
    ]));
    root.appendChild(layerScene);
    root.appendChild(el("p", { class: "rootkit-ess-close", text: "바뀌는 건 브랜드 한 겹. 나머지는 검증된 그대로 쌓여 있습니다." }));

    /* 스크롤 진행 → 단계 */
    var ticking = false;
    function update() {
      ticking = false;
      var vh = window.innerHeight;
      scenes.forEach(function (s) {
        var r = s.wrap.getBoundingClientRect();
        var top = parseFloat(getComputedStyle(s.sticky).top) || 0;
        var run = r.height - s.sticky.offsetHeight;
        var p = run > 0 ? (top - r.top) / run : (r.top < vh / 2 ? 1 : 0);
        p = Math.min(1, Math.max(0, p));
        var i = Math.min(s.count - 1, Math.floor(p * s.count));
        if (i !== s.at) { s.at = i; s.set(i); }
      });
    }
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  })();

  /* HTML에 적힌 줄글도 같은 규칙으로 (스크립트로 그린 글은 el()에서 이미 처리) */
  var pageRoot = document.querySelector(".rootkit");
  if (pageRoot) breakSentences(pageRoot);
})();
