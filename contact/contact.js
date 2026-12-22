/* CONTACT 문의 팝업 — 담당 병하
 * 어느 화면에서든 쓰는 대화형 문의 레이어 팝업입니다. 이 파일과 contact.css만 불러오면
 * 팝업 마크업을 스스로 만들고, 헤더 Contact·LNB Contact·[data-contact-context] 클릭을 가로채 팝업을 엽니다.
 * 다른 스크립트에서는 window.R4Contact.open() 으로 열 수 있어요.
 * 질문·추천 답변은 SERVICES, FLOW 데이터만 고치면 됩니다. */
(() => {
  const DIALOG_HTML = `<dialog class="contact-dialog" id="contact-dialog" aria-labelledby="chat-title">
    <div class="contact-chat">
      <div class="contact-chat-head">
        <div class="contact-chat-top">
          <span class="contact-avatar contact-avatar--lg" aria-hidden="true">R4</span>
          <span class="contact-team" id="team" hidden aria-label="함께 검토하는 그룹"></span>
          <p class="contact-who" id="chat-title"><b>Root4 프로젝트 문의</b><small>질문에 답하시면 문의 내용이 자동으로 정리됩니다</small></p>
          <button type="button" class="contact-icon-btn" id="restart">처음부터 <span aria-hidden="true">↺</span></button>
          <button type="button" class="contact-close" id="close-dialog" aria-label="닫기"><span aria-hidden="true">×</span></button>
        </div>
        <ol class="contact-stepper" id="prog" aria-label="진행 단계">
          <li><b>01</b><span>서비스</span></li>
          <li><b>02</b><span>범위 · 일정</span></li>
          <li><b>03</b><span>담당자 정보</span></li>
        </ol>
      </div>

      <div class="contact-log" id="log" role="log" aria-live="polite" aria-label="문의 대화"></div>

      <div class="contact-composer" id="composer"></div>

      <div class="contact-confirm" id="confirm" hidden role="alertdialog" aria-labelledby="confirm-title" aria-describedby="confirm-desc">
        <div>
          <h4 id="confirm-title">문의 작성을 종료하시겠습니까?</h4>
          <p id="confirm-desc">입력하신 내용은 저장되지 않습니다.</p>
          <div class="contact-row"><button type="button" class="contact-btn contact-btn--outline" id="confirm-stay">계속 작성하기</button><button type="button" class="contact-btn contact-btn--ghost" id="confirm-leave">종료</button></div>
        </div>
      </div>
    </div>
  </dialog>`;
  if (window.R4Contact) return; /* 두 번 불러와도 한 번만 */
  if (!document.getElementById("contact-dialog")) document.body.insertAdjacentHTML("beforeend", DIALOG_HTML);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = () => matchMedia("(max-width: 760px)").matches;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /* 받침에 맞춘 조사: josa("콘텐츠", "은", "는") → "콘텐츠는" */
  const josa = (w, a, b) => { const c = String(w).trim().slice(-1).charCodeAt(0); if (c < 0xac00 || c > 0xd7a3) return `${w}${a}(${b})`; const jong = (c - 0xac00) % 28; return w + (a === "으로" ? (jong && jong !== 8 ? "으로" : "로") : jong ? a : b); };
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  const phoneOk = (v) => /^[0-9+\-\s()]{8,}$/.test(v);

  const SERVICES = [
    { label: "브랜드", items: ["브랜드 전략", "브랜드 아이덴티티(BI)", "콘텐츠 제작", "캠페인"] },
    { label: "디지털", items: ["디지털 전략", "웹사이트", "플랫폼", "이커머스", "모바일 앱", "UX/UI 디자인", "디지털 프로덕트", "개발 · 구축"] },
    { label: "AI", items: ["AI 서비스 기획", "AI 에이전트 · 챗봇", "AX 컨설팅"] },
    { label: "마케팅", items: ["퍼포먼스 마케팅", "채널 운영", "런칭 프로모션"] },
    { label: "경험 디자인", items: ["인터랙티브 경험", "공간 브랜딩", "전시 · 팝업스토어", "미디어 아트", "디지털 사이니지 · 키오스크", "VR · AR 콘텐츠"] },
  ];
  /* ── 담당 그룹 매칭: 서비스 → 함께 볼 그룹 (그룹별 확인 필요) ── */
  const TEAM = {
    ax: { i: "A", name: "AX 그룹", role: "사용자 경험" },
    mk: { i: "M", name: "마케팅그룹", role: "고객 접점" },
    bz: { i: "B", name: "경영그룹", role: "실현 가능성" },
  };
  const TEAM_OF = { 브랜드: "mk", 디지털: "ax", AI: "ax", 마케팅: "mk", "경험 디자인": "ax" };
  /* ── 관련 작업: 고른 서비스와 태그가 겹치는 작업을 대화 안에 보여줘요 ── */
  /* TODO(Projects 연동): Projects 데이터에서 서비스 태그가 맞는 작업을 가져와요.
   * 형식: { title, tags: [서비스 항목명], year, href }. 비어 있으면 관련 작업 카드는 나오지 않아요. */
  const WORKS = [];

  /* 직접 쓴 서비스에 이어 묻는 범위 */
  const UNDECIDED = "아직 정하지 않았어요";
  const GENERIC = ["기획", "디자인", "개발", "콘텐츠 제작", "운영", UNDECIDED];
  const isBid = (a) => ["경쟁 PT", "입찰"].includes(a.method);
  const svcShort = (a) => { const s = [...(a.services?.items || []), a.services?.other].filter(Boolean); return s.length > 1 ? `${s[0]} 외 ${s.length - 1}건` : s[0] || "말씀하신"; };

  /* ── 자유 입력 되묻기: 직접 쓴 답을 정해진 구간으로 바꿔 봅니다 ── */
  const won = (t) => { /* 만원 단위로 */
    let s = t.replace(/[,\s]/g, ""), n = 0, hit = false;
    const m억 = s.match(/(\d+(?:\.\d+)?)억/); if (m억) { n += +m억[1] * 10000; hit = true; s = s.replace(m억[0], ""); }
    const m천 = s.match(/(\d+(?:\.\d+)?)천/); if (m천) { n += +m천[1] * 1000; hit = true; s = s.replace(m천[0], ""); }
    const m백 = s.match(/(\d+(?:\.\d+)?)백/); if (m백) { n += +m백[1] * 100; hit = true; s = s.replace(m백[0], ""); }
    const m만 = s.match(/(\d+(?:\.\d+)?)만/); if (!hit && m만) { n += +m만[1]; hit = true; }
    return hit ? n : null;
  };
  const months = (t) => {
    if (/반년/.test(t)) return 6;
    const y = t.match(/(\d+(?:\.\d+)?)\s*년/), m = t.match(/(\d+)\s*개월|(\d+)\s*달/), w = t.match(/(\d+)\s*주/);
    if (y && !/내년|올해|금년/.test(t)) return +y[1] * 12 + (m ? +(m[1] || m[2]) : 0);
    if (m) return +(m[1] || m[2]);
    if (w) return Math.max(1, Math.round(+w[1] / 4));
    return null;
  };
  const UNSURE = /미정|모르|협의|논의|상담|아직/;
  const NORM = {
    budget: (t) => { if (UNSURE.test(t)) return "미정"; const n = won(t); if (n === null) return null; return n <= 3000 ? "3천만원 이하" : n <= 5000 ? "3천만원 ~ 5천만원" : n <= 10000 ? "5천만원 ~ 1억원" : n <= 30000 ? "1억원 ~ 3억원" : n <= 50000 ? "3억원 ~ 5억원" : n <= 100000 ? "5억원 ~ 10억원" : "10억원 이상"; },
    open: (t) => { if (UNSURE.test(t)) return "미정"; if (/급|빨리|최대한|asap|바로/i.test(t)) return "3개월 이내"; const m = months(t); if (m === null) return null; return m <= 3 ? "3개월 이내" : m <= 6 ? "3~6개월" : m <= 12 ? "6개월 ~ 1년" : "1년 이후"; },
    duration: (t) => { if (UNSURE.test(t)) return "미정"; const m = months(t); if (m === null) return null; return m <= 2 ? "1~2개월" : m <= 5 ? "3~5개월" : m <= 9 ? "6~9개월" : "9개월 이상"; },
    method: (t) => (/pt|피티|경쟁|비딩/i.test(t) ? "경쟁 PT" : /입찰|조달|나라장터/.test(t) ? "입찰" : /수의/.test(t) ? "수의 계약" : UNSURE.test(t) ? "미정" : null),
  };

  /* ── 이메일 오타 제안 ── */
  const DOMAINS = ["gmail.com", "naver.com", "daum.net", "hanmail.net", "kakao.com", "nate.com", "outlook.com", "hotmail.com", "icloud.com", "yahoo.com"];
  const dist = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
  const typoFix = (email) => {
    const at = email.lastIndexOf("@"); if (at < 1) return "";
    const dom = email.slice(at + 1).toLowerCase(); if (DOMAINS.includes(dom)) return "";
    const best = DOMAINS.map((d) => [d, dist(dom, d)]).sort((x, y) => x[1] - y[1])[0];
    return best[1] > 0 && best[1] <= 2 ? email.slice(0, at + 1) + best[0] : "";
  };

  /* 질문 순서. phase = 위쪽 단계(0 서비스, 1 범위·일정, 2 담당자 정보). q는 앞 답을 받아 말을 이어갑니다 */
  const FLOW = [
    { id: "services", phase: 0, label: "서비스", type: "svc" },
    { id: "budget", phase: 1, label: "예산", type: "single", sub: "VAT 별도 기준입니다. 금액을 직접 적어 주셔도 됩니다.",
      q: (a) => `${svcShort(a)} 프로젝트군요.\n예산은 어느 정도로 생각하고 계신가요?`,
      items: ["3천만원 이하", "3천만원 ~ 5천만원", "5천만원 ~ 1억원", "1억원 ~ 3억원", "3억원 ~ 5억원", "5억원 ~ 10억원", "10억원 이상", "미정"] },
    { id: "open", phase: 1, label: "희망 오픈", type: "single",
      q: (a) => `${a.budget === "미정" ? "예산은 상담하면서 함께 정해도 괜찮습니다." : "알겠습니다."}\n희망하시는 오픈 시점은 언제인가요?`,
      items: ["3개월 이내", "3~6개월", "6개월 ~ 1년", "1년 이후", "미정"] },
    { id: "duration", phase: 1, label: "예상 기간", type: "single",
      q: (a) => `${a.open === "3개월 이내" ? "일정이 빠듯한 편이네요. 그만큼 빠르게 움직이겠습니다." : "좋습니다."}\n예상하시는 진행 기간을 알려 주세요.`,
      items: ["1~2개월", "3~5개월", "6~9개월", "9개월 이상", "미정"] },
    { id: "method", phase: 1, label: "진행 방식", type: "single", q: "진행 방식은 어떻게 되나요?", items: ["수의 계약", "경쟁 PT", "입찰", "기타", "미정"] },
    { id: "bid", phase: 1, label: "마감 · RFP", type: "bid", optional: true, when: isBid, sub: "없으면 건너뛰셔도 됩니다.",
      q: "제안 마감일과 제안요청서(RFP)가 있다면 알려 주세요." },
    { id: "brief", phase: 1, label: "프로젝트 소개", type: "text", multiline: true, optional: true, max: 500,
      q: (a) => `${isBid(a) ? "확인했습니다." : "좋습니다."}\n프로젝트를 한두 줄로 소개해 주시면 더 정확하게 준비할 수 있습니다.`, placeholder: "예) 사내 업무 시스템에 AI 검색 기능을 도입하고 싶습니다" },
    { id: "who", phase: 2, label: "담당자", type: "form",
      q: (a) => `${a.brief ? "자세히 알려 주셔서 감사합니다." : "감사합니다."} 이제 회신받으실 정보를 여쭙겠습니다.\n회사명과 성함을 알려 주세요.`,
      fields: [
        { id: "company", label: "회사명", placeholder: "회사 또는 기관명", autocomplete: "organization", full: true, check: (v) => (v ? "" : "회사 또는 기관명을 입력해 주세요.") },
        { id: "name", label: "이름", placeholder: "이름", autocomplete: "name", check: (v) => (v ? "" : "이름을 입력해 주세요.") },
        { id: "position", label: "직책 (선택)", placeholder: "예) 팀장", autocomplete: "organization-title" },
      ] },
    { id: "reach", phase: 2, label: "연락처", type: "form",
      q: (a) => `${a.name}님, 반갑습니다. 거의 다 왔습니다.\n회신받으실 이메일과 연락처를 알려 주세요.`,
      fields: [
        { id: "email", label: "이메일", inputType: "email", placeholder: "name@company.com", autocomplete: "email", full: true, check: (v) => (!v ? "이메일을 입력해 주세요." : emailOk(v) ? "" : "올바른 이메일 형식이 아닙니다.") },
        { id: "phone", label: "연락처 (선택)", inputType: "tel", placeholder: "010-0000-0000", autocomplete: "tel", full: true, check: (v) => (!v || phoneOk(v) ? "" : "올바른 전화번호 형식이 아닙니다.") },
      ] },
    { id: "review", phase: 2, type: "review" },
  ];
  const byId = Object.fromEntries(FLOW.map((f) => [f.id, f]));
  const qText = (f) => (typeof f.q === "function" ? f.q(A) : f.q);

  const dialog = $("contact-dialog"), log = $("log"), comp = $("composer");
  let A = {}, cur = 0, editing = null, run = 0, done = false, opener = null, sending = false, svcActive = false, svcDone = false, svcFrac = 0, src = null, team = [], svcCats = [];

  /* ── 진행 게이지: 단계마다 해당하는 질문 수로 나눠서 참 ── */
  const applies = (f) => f.type !== "review" && (!f.when || f.when(A));
  const answered = (f) => (f.id === "services" ? svcDone : f.id in A);
  function gauge() {
    const nowPhase = done ? 3 : (FLOW[cur] || {}).phase ?? 2;
    $("prog").querySelectorAll("li").forEach((li, p) => {
      const qs = FLOW.filter((f) => f.phase === p && applies(f));
      let fill = qs.filter(answered).length / qs.length;
      if (p === 0 && !svcDone) fill = svcFrac;
      li.style.setProperty("--fill", done ? 1 : fill);
      li.classList.toggle("is-now", p === nowPhase);
      li.setAttribute("aria-current", p === nowPhase ? "step" : "false");
    });
  }

  /* ── 말풍선 ── */
  function scroll() { requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; }); }
  function add(html) {
    const box = document.createElement("div");
    box.innerHTML = html.trim();
    const el = box.firstElementChild;
    log.appendChild(el); scroll();
    return el;
  }
  const lastIsBot = () => log.lastElementChild?.classList.contains("contact-msg--bot");
  const botMsg = (text, sub) => add(`<div class="contact-msg contact-msg--bot${lastIsBot() ? " is-cont" : ""}"><span class="contact-avatar" aria-hidden="true">R4</span><p class="contact-bubble">${esc(text)}${sub ? `<small>${esc(sub)}</small>` : ""}</p></div>`);
  const wait = (ms, id) => new Promise((r) => setTimeout(() => r(id === run), reduce ? 0 : ms));
  async function typing(ms = 650) {
    const id = run;
    const t = add(`<div class="contact-msg contact-msg--bot${lastIsBot() ? " is-cont" : ""}"><span class="contact-avatar" aria-hidden="true">R4</span><span class="contact-typing" aria-label="입력 중"><i></i><i></i><i></i></span></div>`);
    const ok = await wait(ms, id);
    t.remove();
    return ok;
  }
  async function say(text, sub, ms) { const id = run; if (!(await typing(ms))) return false; if (id !== run) return false; botMsg(text, sub); return true; }
  function meSay(text, edit, q) {
    return add(`<div class="contact-msg contact-msg--me"${q ? ` data-q="${q}"` : ""}><p class="contact-bubble${text ? "" : " is-skip"}">${esc(text || "건너뛰기")}</p>${edit ? `<button type="button" class="contact-edit" data-edit="${edit}">수정</button>` : ""}</div>`);
  }

  /* 사람이 답한 말: 보여줄 글 */
  function answerText(f, v) {
    if (f.type === "form") return f.fields.map((x) => A[x.id]).filter(Boolean).join(" · ");
    if (v === null || v === undefined || v === "") return "";
    if (f.type === "svc") return [...v.items, v.other ? `기타: ${v.other}` : ""].filter(Boolean).join(", ");
    if (f.type === "bid") return [v.deadline ? `마감 ${v.deadline}` : "", v.rfp ? `RFP · ${v.rfp}` : ""].filter(Boolean).join(" / ");
    return A[f.id + "Note"] ? `${v} (${A[f.id + "Note"]})` : v;
  }
  const meMsg = (f) => meSay(answerText(f, A[f.id]), f.id, f.id);
  function updateMe(f) {
    const el = log.querySelector(`[data-q="${f.id}"]`);
    if (!el) { meMsg(f); return; }
    const t = answerText(f, A[f.id]), b = el.querySelector(".contact-bubble");
    b.textContent = t || "건너뛰기"; b.classList.toggle("is-skip", !t);
    el.classList.remove("is-updated"); void el.offsetWidth; el.classList.add("is-updated");
  }

  /* ── 질문 진행 ── */
  async function ask(i) {
    while (i < FLOW.length && FLOW[i].type !== "review" && !applies(FLOW[i])) i++;
    cur = i; gauge();
    const f = FLOW[i];
    comp.innerHTML = "";
    if (f.type === "svc") { if ((await askServices(false)) && (await afterServices())) ask(i + 1); return; }
    if (f.id === "bid" && !team.includes("bz")) { if (!(await join(["bz"], `${A.method}${A.method === "입찰" ? "이라면" : "라면"} 일정이 중요하겠네요.\n일정과 범위를 챙기는 경영그룹이 함께하겠습니다.`))) return; }
    if (f.type === "review") { if (!(await say("문의 내용을 정리했습니다. 확인해 주세요.", "", 900))) return; reviewCard(); composer(f); return; }
    if (!(await say(qText(f), f.sub))) return;
    composer(f);
  }
  /* 답을 저장하고 다음으로. posted = 말풍선을 이미 올렸는지 */
  function answer(f, v, posted) {
    if (f.type !== "form") A[f.id] = v;
    if (editing) {
      updateMe(f);
      const wasMethod = f.id === "method";
      editing = null;
      /* 진행 방식이 바뀌어 마감·RFP 질문이 필요 없어지면 그 답을 지워요 */
      if (wasMethod && !isBid(A) && "bid" in A) { delete A.bid; log.querySelector('[data-q="bid"]')?.remove(); }
      if (wasMethod && isBid(A) && !("bid" in A) && cur > FLOW.indexOf(byId.bid)) { editing = byId.bid; botMsg(qText(byId.bid), byId.bid.sub); composer(byId.bid); gauge(); return; }
      gauge();
      if (FLOW[cur].type === "review") refreshReview();
      composer(FLOW[cur]);
      return;
    }
    if (!posted) meMsg(f);
    ask(FLOW.indexOf(f) + 1);
  }

  /* 정해진 보기가 있는 질문에 직접 쓴 답 → 구간으로 바꿔 되묻기 */
  async function clarify(f, raw) {
    const id = run;
    comp.innerHTML = "";
    const bubble = editing ? meSay(raw) : meSay(raw, f.id, f.id);
    const guess = NORM[f.id]?.(raw);
    let value = raw, note = "";
    if (guess) {
      if (!(await say(`'${josa(guess, "으로", "로").replace(guess, guess + "'")} 이해했습니다. 맞을까요?`))) return;
      const r = await ask1({ label: "확인", suggestions: ["맞습니다", "다른 구간을 고를게요"], placeholder: "다르게 말씀해 주셔도 됩니다" });
      meSay(r);
      if (r === "맞습니다") { value = guess; note = raw; }
      else if (r === "다른 구간을 고를게요") {
        if (!(await say("가장 가까운 것을 골라 주세요."))) return;
        value = await ask1({ label: f.label, suggestions: f.items, placeholder: "직접 입력하셔도 됩니다" }); note = raw; meSay(value);
      } else { value = r; }
    } else {
      if (!(await say("정확하게 정리하기 위해, 가장 가까운 것을 골라 주시겠어요?", "입력하신 내용을 그대로 두셔도 됩니다."))) return;
      const r = await ask1({ label: f.label, suggestions: [...f.items, "입력한 그대로 둘게요"], placeholder: "직접 입력하셔도 됩니다" });
      meSay(r);
      if (r !== "입력한 그대로 둘게요") { value = r; note = raw; }
    }
    if (id !== run) return;
    if (note && value !== raw) A[f.id + "Note"] = note; else delete A[f.id + "Note"];
    bubble.querySelector(".contact-bubble").textContent = answerText(f, value);
    answer(f, value, true);
  }

  /* ── 입력창이 기본, 그 위에 추천 답변 칩. 추천을 누르면 그대로 보내지고, 직접 써서 보내도 돼요 ── */
  function freeInput(o, onSubmit) {
    const id = run;
    const sug = (o.suggestions || []).map((s) => `<button type="button" class="contact-chip contact-chip--sug" ${o.multi ? 'aria-pressed="false"' : ""} data-v="${esc(s)}">${o.multi ? '<span class="contact-check" aria-hidden="true">✓</span>' : ""}${esc(s)}</button>`).join("")
      + (o.optional ? `<button type="button" class="contact-chip contact-chip--sug contact-chip--skip" data-skip>건너뛰기</button>` : "");
    const field = o.multiline
      ? `<textarea class="contact-input" id="c-in" maxlength="${o.max || 500}" placeholder="${esc(o.placeholder || "")}" aria-label="${esc(o.label || "답변")}">${esc(o.value || "")}</textarea>`
      : `<input class="contact-input" id="c-in" type="text" maxlength="${o.max || 100}" placeholder="${esc(o.placeholder || "")}" value="${esc(o.value || "")}" aria-label="${esc(o.label || "답변")}">`;
    comp.innerHTML = `<div>${o.head || ""}${sug ? `<div class="contact-suggest" role="group" aria-label="추천 답변"><span class="contact-suggest-label">${o.multi ? "여러 개 선택할 수 있어요 · 선택 후 보내기" : "추천 답변"}</span>${sug}</div>` : ""}
      <div class="contact-comp-row">${field}<button type="button" class="contact-send" id="c-ok" aria-label="보내기">↑</button></div>
      ${o.multiline ? `<div class="contact-comp-foot"><span></span><span class="contact-counter" id="c-count">${(o.value || "").length} / ${o.max || 500}</span></div>` : ""}
      <p class="contact-comp-msg" id="c-msg"></p></div>`;
    const input = $("c-in"), send = $("c-ok");
    const msg = (t) => { const m = $("c-msg"); m.textContent = t; if (t) { m.classList.remove("is-shake"); void m.offsetWidth; m.classList.add("is-shake"); } };
    const finish = (v, chip) => { if (id !== run) return; onSubmit(v, chip); };
    const picked = () => [...comp.querySelectorAll('.contact-chip--sug[aria-pressed="true"]')].map((c) => c.dataset.v);
    const sync = () => { send.setAttribute("aria-disabled", input.value.trim() || picked().length ? "false" : "true"); if ($("c-count")) $("c-count").textContent = `${input.value.length} / ${o.max || 500}`; msg(""); };
    const ok = () => {
      const v = input.value.trim();
      if (o.multi) { if (!v && !picked().length) return msg("하나 이상 선택하시거나 직접 입력해 주세요."); return finish({ picked: picked(), text: v }, false); }
      if (!v) return msg(o.optional ? "답변을 입력하시거나 '건너뛰기'를 선택해 주세요." : "답변을 입력하시거나 추천 답변을 선택해 주세요.");
      finish(v, false);
    };
    input.addEventListener("input", sync); sync();
    send.addEventListener("click", ok);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter" && (!o.multiline || !e.shiftKey)) { e.preventDefault(); ok(); } });
    comp.querySelectorAll(".contact-chip--sug").forEach((c) => c.addEventListener("click", () => {
      if (o.multi && !c.hasAttribute("data-skip")) { c.setAttribute("aria-pressed", c.getAttribute("aria-pressed") !== "true"); sync(); return; }
      c.classList.add("is-picked");
      setTimeout(() => finish(c.hasAttribute("data-skip") ? "" : c.dataset.v, true), reduce ? 0 : 160);
    }));
    bindCancel();
    if (!mobile()) input.focus({ preventScroll: true });
  }
  const ask1 = (o) => new Promise((res) => freeInput(o, (v) => { comp.innerHTML = ""; res(v); }));
  const bindCancel = () => comp.querySelector("[data-cancel]")?.addEventListener("click", () => { editing = null; composer(FLOW[cur]); });

  /* 입력칸 여러 개를 한 번에 (회사명·이름·직책 / 이메일·연락처) */
  function formInput(f, head) {
    comp.innerHTML = `<div>${head || ""}<div class="contact-form">${f.fields.map((x) => `
      <label class="contact-form-field${x.full ? " is-full" : ""}"><span>${esc(x.label)}</span>
        <input class="contact-input" id="c-${x.id}" type="${x.inputType || "text"}" ${x.inputType === "email" ? 'inputmode="email"' : x.inputType === "tel" ? 'inputmode="tel"' : ""} autocomplete="${x.autocomplete || "off"}" placeholder="${esc(x.placeholder || "")}" value="${esc(A[x.id] || "")}"></label>`).join("")}
      </div><div class="contact-comp-foot"><p class="contact-comp-msg" id="c-msg" style="margin:0"></p><button type="button" class="contact-send" id="c-ok" aria-label="보내기">↑</button></div></div>`;
    const msg = (t, html) => { const m = $("c-msg"); if (html) m.innerHTML = html; else m.textContent = t; if (t || html) { m.classList.remove("is-shake"); void m.offsetWidth; m.classList.add("is-shake"); } };
    let typoOk = "";
    const ok = () => {
      for (const x of f.fields) {
        const el = $("c-" + x.id), v = el.value.trim(), err = x.check ? x.check(v) : "";
        el.setAttribute("aria-invalid", err ? "true" : "false");
        if (err) { el.focus(); return msg(err); }
      }
      /* 이메일 오타 제안 */
      const em = $("c-email");
      if (em) {
        const fix = typoFix(em.value.trim());
        if (fix && typoOk !== em.value.trim()) {
          msg("", `혹시 <b>${esc(fix)}</b> 아니신가요? <button type="button" class="contact-link" data-fix>고치기</button> <button type="button" class="contact-link" data-keep>입력한 그대로 보내기</button>`);
          $("c-msg").querySelector("[data-fix]").addEventListener("click", () => { em.value = fix; msg(""); em.focus(); });
          $("c-msg").querySelector("[data-keep]").addEventListener("click", () => { typoOk = em.value.trim(); ok(); });
          return;
        }
      }
      f.fields.forEach((x) => (A[x.id] = $("c-" + x.id).value.trim()));
      A[f.id] = true;
      answer(f, true);
    };
    $("c-ok").addEventListener("click", ok);
    comp.querySelectorAll("input").forEach((el, k, all) => el.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      if (k < all.length - 1) all[k + 1].focus(); else ok();
    }));
    comp.querySelectorAll("input").forEach((el) => el.addEventListener("input", () => { el.setAttribute("aria-invalid", "false"); msg(""); }));
    bindCancel();
    if (!mobile()) comp.querySelector("input").focus({ preventScroll: true });
  }

  /* ── 서비스: 분야를 먼저 고르고(여러 개), 고른 분야마다 정해진 작업 목록에서 고르는 대화 ── */
  async function askServices(redo) {
    svcActive = true; svcDone = false;
    A.services = { items: [], other: "" }; svcFrac = 0; gauge();
    const hello = src?.context ? `안녕하세요, Root4입니다. '${josa(src.context, "을", "를").replace(src.context, src.context + "'")} 보고 오셨군요.\n` : "안녕하세요, Root4입니다.\n";
    if (!(await say(redo ? "서비스를 다시 여쭙겠습니다.\n어떤 분야의 프로젝트인가요?" : `${hello}어떤 분야의 프로젝트를 계획하고 계신가요?`, "여러 분야를 함께 선택하셔도 됩니다. 목록에 없다면 직접 적어 주세요."))) return false;
    const c = await ask1({ label: "분야", multi: true, suggestions: SERVICES.map((g) => g.label), placeholder: "예) 쇼핑몰 리뉴얼, 사내 교육 콘텐츠" });
    meSay([...c.picked, c.text].filter(Boolean).join(", "), "services");
    /* 고른 분야 + 직접 쓴 항목(쉼표로 여러 개)을 모두 차례로 여쭤봐요 */
    const customs = c.text.split(/[,，、·\n]/).map((t) => t.trim()).filter(Boolean);
    const cats = [
      ...SERVICES.filter((g) => c.picked.includes(g.label)),
      ...customs.map((t) => ({ label: t, custom: true, items: GENERIC })),
    ];
    svcCats = c.picked.slice();
    svcFrac = 1 / (cats.length + 1); gauge();
    for (let k = 0; k < cats.length; k++) {
      const g = cats[k];
      const lead = k === 0 ? (cats.length > 1 ? `좋습니다. ${cats.length}가지를 차례로 여쭙겠습니다.\n` : "좋습니다.\n") : k === cats.length - 1 ? "마지막으로, " : "다음은 ";
      const q = g.custom ? `'${josa(g.label, "은", "는").replace(g.label, g.label + "'")} 어떤 작업이 필요하신가요?` : `${g.label} 분야에서는 어떤 작업이 필요하신가요?`;
      if (!(await say(lead + q, cats.length > 1 ? `${k + 1} / ${cats.length}` : g.custom ? "필요한 범위를 골라 주시거나 자세히 적어 주세요." : ""))) return false;
      const r = await ask1({ label: g.label, multi: true, suggestions: g.items, placeholder: g.custom ? "예) 교육 영상 10편 기획과 제작" : `${g.label} 분야에서 필요한 작업을 입력해 주세요` });
      const got = [...r.picked.filter((x) => x !== UNDECIDED), r.text].filter(Boolean);
      meSay([...r.picked, r.text].filter(Boolean).join(", "), "services");
      if (g.custom) A.services.items.push(got.length ? `${g.label} (${got.join(", ")})` : g.label);
      else A.services.items.push(...got);
      svcFrac = (k + 2) / (cats.length + 1); gauge();
    }
    svcActive = false; svcDone = true; gauge();
    return true;
  }
  /* 서비스 수정: 대화 끝에서 서비스만 다시 묻고, 하던 질문으로 돌아가요 */
  async function editServices() {
    editing = null; comp.innerHTML = "";
    const id = run;
    if (!(await askServices(true)) || id !== run) return;
    const f = FLOW[cur];
    if (f.type === "review") { $("review")?.closest(".contact-msg")?.remove(); if (!(await say("수정한 내용으로 다시 정리했습니다.", "", 500))) return; reviewCard(); composer(f); }
    else if (f.type !== "svc") { if (!(await say("이어서 여쭙겠습니다.\n" + qText(f), f.sub))) return; composer(f); }
  }

  /* ── 그룹 합류: 대화에 그룹 아바타가 들어오고, 위쪽 머리에도 쌓여요 ── */
  function teamHead() {
    $("team").innerHTML = team.map((k) => `<span class="contact-avatar contact-avatar--team" title="${esc(TEAM[k].name)}">${TEAM[k].i}</span>`).join("");
    $("team").hidden = !team.length;
  }
  async function join(keys, text) {
    const id = run;
    keys = keys.filter((k) => !team.includes(k));
    if (!keys.length) return true;
    for (const k of keys) {
      if (!(await wait(350, id))) return false;
      add(`<div class="contact-join"><span class="contact-avatar contact-avatar--team" aria-hidden="true">${TEAM[k].i}</span><span><b>${esc(TEAM[k].name)}</b>이 대화에 참여했습니다 · ${esc(TEAM[k].role)}</span></div>`);
      team.push(k); teamHead();
    }
    return say(text, "", 600);
  }
  async function afterServices() {
    const keys = [...new Set(svcCats.map((c) => TEAM_OF[c]).filter(Boolean))];
    if (!keys.length) keys.push("ax");
    const names = keys.map((k) => TEAM[k].name);
    if (!(await join(keys, `이 프로젝트는 ${names.join("과 ")}이 함께 검토하겠습니다.`))) return false;
    /* 관련 작업 카드 */
    const picked = A.services.items;
    const works = WORKS.map((w) => [w, w.tags.filter((t) => picked.includes(t)).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([w]) => w);
    if (works.length) {
      if (!(await say("비슷한 작업을 소개해 드릴게요. 참고가 되실 거예요.", "", 600))) return false;
      add(`<div class="contact-msg contact-msg--bot is-cont" style="max-width:100%"><span class="contact-avatar" aria-hidden="true">R4</span><div class="contact-works">${works.map((w) => `<a class="contact-work" data-route="projects" href="${esc(w.href || (window.ROOT4?.href ? ROOT4.href("projects") : "#"))}" target="_blank" rel="noopener"><span class="contact-work-thumb" aria-hidden="true"></span><b>${esc(w.title)}</b><small>${esc(w.tags.slice(0, 2).join(" · "))} · ${w.year}</small></a>`).join("")}</div></div>`);
      if (!(await wait(500, run))) return false;
    }
    return true;
  }

  /* ── 브리프 가져가기: 인쇄(PDF 저장)와 복사 ── */
  function briefText() {
    return [`[Root4 프로젝트 문의] ${A.company || ""}`, ...ROWS().filter(([, , t]) => t).map(([l, , t]) => `${l}: ${t}`), team.length ? `함께 검토할 그룹: ${team.map((k) => TEAM[k].name).join(", ")}` : "", `접수: ${new Date().toLocaleString("ko-KR")}`].filter(Boolean).join("\n");
  }
  function printBrief() {
    let box = document.querySelector(".contact-print");
    if (!box) { box = document.createElement("div"); box.className = "contact-print"; document.body.appendChild(box); }
    box.innerHTML = `<p class="contact-print-eyebrow">ROOT4 · PROJECT BRIEF</p><h1>${esc(A.company || "")} 프로젝트 문의</h1><dl>${ROWS().map(([l, , t]) => `<dt>${esc(l)}</dt><dd>${esc(t || "-")}</dd>`).join("")}${team.length ? `<dt>함께 검토할 그룹</dt><dd>${team.map((k) => esc(TEAM[k].name)).join(", ")}</dd>` : ""}</dl><p class="contact-print-foot">접수 ${esc(new Date().toLocaleString("ko-KR"))} · root4</p>`;
    try { window.print(); } catch (e) { /* 인쇄가 막힌 환경 */ }
  }

  /* ── 입력 영역: 질문 종류마다 모양이 바뀜 ── */
  function composer(f) {
    const ed = editing ? `<p class="contact-editing"><span>'${esc(editing.label)}' 답변을 수정하고 있습니다.</span><button type="button" class="contact-icon-btn" data-cancel>취소</button></p>` : "";
    const v = A[f.id];
    if (f.type === "single" || f.type === "text") {
      return freeInput({ head: ed, label: f.label, suggestions: f.items || f.suggest, optional: f.optional, placeholder: f.placeholder || "직접 입력하시거나 추천 답변을 선택해 주세요", multiline: f.multiline, max: f.max, value: editing && typeof v === "string" && f.type === "text" ? v : "" },
        (val, chip) => { if (f.type === "single" && !chip && !f.items.includes(val)) clarify(f, val); else { delete A[f.id + "Note"]; answer(f, val); } });
    }
    if (f.type === "form") return formInput(f, ed);
    let html = "";
    if (f.type === "bid") {
      html = `<div class="contact-comp-row"><input class="contact-input" id="c-date" type="date" aria-label="제안 마감일" value="${esc(v?.deadline || "")}" style="flex:0 0 180px">
          <label class="contact-file"><input type="file" id="c-file" accept=".pdf,.doc,.docx,.hwp,.ppt,.pptx,.zip"><span class="contact-file-btn">RFP 첨부</span><span class="contact-file-name" id="c-fname">${esc(v?.rfp || "PDF, DOC, HWP, PPT, ZIP · 최대 4MB")}</span></label></div>
        <div class="contact-comp-foot"><button type="button" class="contact-btn contact-btn--ghost" data-skip>건너뛰기</button><button type="button" class="contact-btn contact-btn--primary" id="c-ok">다음 <span aria-hidden="true">→</span></button></div>
        <p class="contact-comp-msg" id="c-msg"></p>`;
    } else if (f.type === "review") {
      html = `<label class="contact-agree"><input type="checkbox" id="c-agree"><span><b>개인정보 수집·이용에 동의합니다. (필수)</b><br>문의 답변을 위해 회사명, 이름, 연락처, 이메일을 수집하며, 답변 후 1년간 보관합니다.</span></label>
        <div class="contact-comp-foot"><span class="contact-comp-msg" id="c-msg" style="margin:0"></span><button type="button" class="contact-btn contact-btn--primary contact-btn--lg" id="c-ok" aria-disabled="true">문의 접수 <span aria-hidden="true">↗</span></button></div>`;
    }
    comp.innerHTML = `<div>${ed}${html}</div>`;
    bind(f);
  }
  function bind(f) {
    const msg = (t) => { const m = $("c-msg"); if (!m) return; m.textContent = t; if (t) { m.classList.remove("is-shake"); void m.offsetWidth; m.classList.add("is-shake"); } };
    bindCancel();
    comp.querySelector("[data-skip]")?.addEventListener("click", () => answer(f, null));
    if (f.type === "bid") {
      let fileName = A.bid?.rfp || "";
      $("c-file").addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 4 * 1024 * 1024) { e.target.value = ""; return msg("4MB 이하 파일만 첨부할 수 있습니다."); }
        fileName = file.name; $("c-fname").textContent = file.name; msg("");
      });
      $("c-ok").addEventListener("click", () => {
        const d = $("c-date").value;
        if (!d && !fileName) return answer(f, null);
        answer(f, { deadline: d, rfp: fileName });
      });
    } else if (f.type === "review") {
      const agree = $("c-agree"), btn = $("c-ok");
      agree.addEventListener("change", () => { btn.setAttribute("aria-disabled", agree.checked ? "false" : "true"); msg(""); });
      btn.addEventListener("click", () => { if (!agree.checked) return msg("개인정보 수집·이용에 동의해 주세요."); submit(); });
    }
  }

  /* ── 확인 카드 ── */
  const ROWS = () => [
    ["서비스", "services", answerText(byId.services, A.services)],
    ["예산", "budget", answerText(byId.budget, A.budget)], ["희망 오픈", "open", answerText(byId.open, A.open)],
    ["예상 기간", "duration", answerText(byId.duration, A.duration)], ["진행 방식", "method", answerText(byId.method, A.method)],
    ...(isBid(A) ? [["마감 · RFP", "bid", answerText(byId.bid, A.bid)]] : []),
    ["프로젝트 소개", "brief", A.brief || ""],
    ["회사명", "who", A.company], ["이름", "who", A.name], ["직책", "who", A.position],
    ["이메일", "reach", A.email], ["연락처", "reach", A.phone],
  ];
  function reviewHTML() {
    return `<div class="contact-review" id="review"><dl>${ROWS().map(([l, q, t]) => `<dt>${esc(l)}</dt><dd class="${t ? "" : "is-empty"}">${esc(t || "입력 안 함")}</dd><dd><button type="button" class="contact-edit" data-edit="${q}">수정</button></dd>`).join("")}</dl></div>`;
  }
  function reviewCard() { add(`<div class="contact-msg contact-msg--bot is-cont" style="max-width:100%"><span class="contact-avatar" aria-hidden="true">R4</span>${reviewHTML()}</div>`); }
  function refreshReview() { const r = $("review"); if (r) r.outerHTML = reviewHTML(); }

  /* 수정: 사람 말풍선이나 확인 카드의 '수정'을 누르면 그 질문을 다시 받아요 */
  log.addEventListener("click", (e) => {
    const b = e.target.closest("[data-edit]");
    if (!b || done || sending || svcActive) return;
    if (b.dataset.edit === "services") return editServices();
    editing = byId[b.dataset.edit];
    composer(editing);
  });

  /* ── 접수 ── */
  function collect() {
    return {
      services: A.services?.items || [], other: A.services?.other || "",
      scope: { budget: A.budget || "", budgetNote: A.budgetNote || "", open: A.open || "", openNote: A.openNote || "", duration: A.duration || "", durationNote: A.durationNote || "", method: A.method || "", methodNote: A.methodNote || "" },
      bid: A.bid || null, brief: A.brief || "",
      contact: { company: A.company || "", name: A.name || "", position: A.position || "", phone: A.phone || "", email: A.email || "" },
      source: src, team: team.map((k) => TEAM[k].name), agree: true, sentAt: new Date().toISOString(),
    };
  }
  async function submit() {
    if (sending) return;
    sending = true;
    const btn = $("c-ok"), id = run;
    btn.setAttribute("aria-busy", "true"); btn.innerHTML = `<span class="contact-spin" aria-hidden="true"></span> 접수 중`;
    const data = collect(); /* TODO(메일 템플릿 작업): data를 발송 API로 보내고 결과에 따라 성공/실패 처리 */
    const ok = await wait(1200, id);
    sending = false;
    if (!ok) return;
    const failed = false; /* 발송 API 연결 후 실제 결과로 바꿉니다 */
    if (failed) { btn.removeAttribute("aria-busy"); btn.innerHTML = `다시 시도 <span aria-hidden="true">↻</span>`; $("c-msg").textContent = "전송에 실패했습니다. 잠시 후 다시 시도해 주세요."; return; }
    done = true; editing = null; gauge();
    comp.innerHTML = "";
    log.querySelectorAll(".contact-edit").forEach((x) => x.remove());
    add(`<div class="contact-msg contact-msg--bot" style="max-width:100%"><div class="contact-done"><svg viewBox="0 0 88 88" aria-hidden="true"><circle cx="44" cy="44" r="40"/><path d="M28 45 l11 11 l21 -23"/></svg><h3 tabindex="-1" id="done-title">문의가 접수되었습니다</h3><p>${esc(A.name)}님, 내용을 검토한 후 ${esc(A.email)}로 회신드리겠습니다.</p><div class="contact-row"><button type="button" class="contact-btn contact-btn--outline" id="done-print">브리프 PDF 저장</button><button type="button" class="contact-btn contact-btn--outline" id="done-copy">내용 복사</button></div><div class="contact-row"><button type="button" class="contact-btn contact-btn--ghost" id="done-close">닫기</button><a class="contact-btn contact-btn--ghost" data-route="projects">작업 보러 가기 <span aria-hidden="true">↗</span></a></div><p class="contact-done-note" id="done-note" aria-live="polite">사내 공유용으로 문의 내용을 저장해 두실 수 있습니다.</p></div></div>`);
    $("done-close").addEventListener("click", () => close(true));
    $("done-print").addEventListener("click", printBrief);
    $("done-copy").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(briefText()); $("done-note").textContent = "문의 내용을 복사했습니다."; }
      catch (e) { $("done-note").textContent = "복사할 수 없는 환경입니다. 'PDF 저장'을 이용해 주세요."; }
    });
    $("done-title").focus({ preventScroll: true });
  }

  /* ── 들어온 경로: 어디서, 무엇을 눌러 열었는지 함께 접수합니다 ── */
  function source(from) {
    const q = new URLSearchParams(location.search);
    const trig = !from ? "direct" : from.closest(".r4-contact") ? "header" : from.closest(".r4-rail, .r4-tabbar, .r4-rail-item, [class*='r4-tab']") ? "menu" : from.id === "open-dialog" ? "page-button" : from.dataset.contactContext ? "content" : "other";
    return {
      page: document.body.dataset.menu || "", path: location.pathname, trigger: trig,
      context: from?.dataset?.contactContext || q.get("project") || "",
      referrer: document.referrer || "",
      utm: Object.fromEntries([...q].filter(([k]) => k.startsWith("utm_"))),
    };
  }

  /* ── 모바일 키보드: 키보드가 올라오면 시트 높이를 보이는 화면에 맞추고 마지막 말을 보이게 해요 ── */
  const vv = window.visualViewport;
  function fitKeyboard() {
    if (!vv || !dialog.open) return;
    if (!mobile()) { dialog.style.removeProperty("height"); dialog.style.removeProperty("margin-bottom"); return; }
    const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    dialog.style.height = kb > 80 ? `${vv.height}px` : "";
    dialog.style.marginBottom = kb > 80 ? `${kb}px` : "";
    scroll();
  }
  vv?.addEventListener("resize", fitKeyboard);
  vv?.addEventListener("scroll", fitKeyboard);
  comp.addEventListener("focusin", () => setTimeout(fitKeyboard, 250));

  /* ── 열고 닫기 (Dialog 계약: ×, Esc, 바깥 누르기) ── */
  function reset() {
    run++; A = {}; cur = 0; editing = null; done = false; sending = false; svcActive = false; svcDone = false; svcFrac = 0; team = []; svcCats = [];
    log.innerHTML = ""; comp.innerHTML = ""; gauge(); teamHead();
  }
  const dirty = () => !done && (svcActive ? log.querySelector(".contact-msg--me") !== null : Object.keys(A).length > 0);
  function open(from) {
    opener = from || document.activeElement;
    if (dialog.open) return;
    dialog.showModal();
    if (done || !log.children.length) { reset(); src = source(from); ask(0); }
    fitKeyboard();
  }
  function close(force) {
    if (!force && dirty()) { $("confirm").hidden = false; $("confirm-stay").focus(); return; }
    $("confirm").hidden = true;
    const fin = () => {
      dialog.classList.remove("is-closing"); dialog.close(); if (force || done) reset(); opener?.focus?.();
      /* Contact 주소로 바로 들어온 경우: 닫으면 보던 화면(없으면 Projects)으로 돌아가요 */
      if (document.body.dataset.menu === "contact" && !window.R4ContactStay) {
        const same = document.referrer && new URL(document.referrer).origin === location.origin;
        if (same && history.length > 1) history.back(); else if (window.ROOT4?.href) location.href = ROOT4.href("projects");
      }
    };
    if (reduce) return fin();
    dialog.classList.add("is-closing"); setTimeout(fin, 180);
  }
  $("open-dialog")?.addEventListener("click", (e) => open(e.currentTarget));
  $("close-dialog").addEventListener("click", () => close());
  $("restart").addEventListener("click", () => { reset(); ask(0); });
  $("confirm-stay").addEventListener("click", () => { $("confirm").hidden = true; $("close-dialog").focus(); });
  $("confirm-leave").addEventListener("click", () => close(true));
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); if (!$("confirm").hidden) { $("confirm").hidden = true; return; } close(); });
  dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });
  /* 헤더의 Contact 버튼, 레일(LNB)·탭바의 Contact 메뉴, 화면 속 문의 링크(data-contact-context)를 누르면 지금 화면 위에 팝업이 열려요 */
  document.addEventListener("click", (e) => {
    const a = e.target.closest('.r4-contact, [data-route="contact"], [data-contact-context]');
    if (!a || dialog.contains(a)) return;
    e.preventDefault(); open(a);
  });

  window.R4Contact = { open: (from) => open(from || null) };

  /* Contact 주소(/contact/)로 바로 들어오면 팝업이 열린 상태로 시작해요 */
  if (document.body.dataset.menu === "contact" || location.hash === "#contact") open(null);
})();
