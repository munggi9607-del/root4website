/* CONTACT 화면 전용 스크립트 — 담당 병하
 * 선택지 문구는 SERVICES, SCOPE 데이터만 고치면 됩니다. */
{
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const SERVICES = [
    { id: "brand", label: "브랜드", items: ["브랜드 전략", "브랜드 아이덴티티(BI)", "콘텐츠 제작", "캠페인"] },
    { id: "digital", label: "디지털", items: ["디지털 전략", "웹사이트", "플랫폼", "이커머스", "모바일 앱", "UX/UI 디자인", "디지털 프로덕트", "개발 · 구축"] },
    { id: "ai", label: "AI", items: ["AI 서비스 기획", "AI 에이전트 · 챗봇", "AX 컨설팅"] },
    { id: "marketing", label: "마케팅", items: ["퍼포먼스 마케팅", "채널 운영", "런칭 프로모션"] },
    { id: "experience", label: "경험 디자인", items: ["인터랙티브 경험", "공간 브랜딩", "전시 · 팝업스토어", "미디어 아트", "디지털 사이니지 · 키오스크", "VR · AR 콘텐츠"] },
  ];
  const SCOPE = [
    { id: "budget", label: "예산", sub: "예산", note: "VAT 별도", items: ["3천만원 이하", "3천만원 ~ 5천만원", "5천만원 ~ 1억원", "1억원 ~ 3억원", "3억원 ~ 5억원", "5억원 ~ 10억원", "10억원 이상", "미정"] },
    { id: "start", label: "희망 오픈 시점", sub: "희망 오픈 시점", items: ["3개월 이내", "3~6개월", "6개월 ~ 1년", "1년 이후", "미정"] },
    { id: "duration", label: "예상 기간", sub: "예상 기간", items: ["1~2개월", "3~5개월", "6~9개월", "9개월 이상", "미정"] },
    { id: "method", label: "진행 방식", sub: "진행 방식", items: ["수의 계약", "경쟁 PT", "입찰", "기타", "미정"] },
  ];

  const state = { step: 0, services: new Set(), scope: {} };
  const dialog = $("contact-dialog"), dlg = $("dlg"), stage = $("stage");
  const steps = [...stage.querySelectorAll(".contact-step")];
  const TOTAL = 3;
  let opener = null;

  /* ── 선택지 그리기 ── */
  $("svc-groups").innerHTML = SERVICES.map((g) => `
    <fieldset class="contact-group"><legend>${g.label} <small id="cnt-${g.id}"></small></legend>
      <div class="contact-chips">${g.items.map((it) => `<button type="button" class="contact-chip" aria-pressed="false" data-svc="${esc(g.label + " · " + it)}" data-g="${g.id}"><span class="contact-check" aria-hidden="true">✓</span>${esc(it)}</button>`).join("")}</div>
    </fieldset>`).join("");
  $("svc-groups").style.cssText = "display:flex;flex-direction:column;gap:var(--space-24)";
  $("scope-groups").innerHTML = SCOPE.map((g) => `
    <fieldset class="contact-group"><legend id="lg-${g.id}">${g.label}${g.note ? ` <small>${g.note}</small>` : ""}</legend>
      <div class="contact-chips" role="radiogroup" aria-labelledby="lg-${g.id}">${g.items.map((it, i) => `<button type="button" class="contact-chip" role="radio" aria-checked="false" tabindex="${i ? -1 : 0}" data-scope="${g.id}" data-v="${esc(it)}"><span class="contact-check" aria-hidden="true">✓</span>${esc(it)}</button>`).join("")}</div>
    </fieldset>`).join("") + `
    <div class="contact-rfp" id="rfp" hidden>
      <p class="contact-rfp-title">경쟁 PT · 입찰 정보 <small>선택 입력</small></p>
      <div class="contact-fields">
        <div class="contact-field"><label for="f-deadline">제안 마감일</label><input class="contact-input" id="f-deadline" type="date"></div>
        <div class="contact-field"><label for="f-rfp">제안요청서(RFP)</label>
          <label class="contact-file"><input type="file" id="f-rfp" accept=".pdf,.doc,.docx,.hwp,.ppt,.pptx,.zip"><span class="contact-file-btn">파일 선택</span><span class="contact-file-name" id="rfp-name">PDF, DOC, HWP, PPT, ZIP · 최대 20MB</span></label>
        </div>
      </div>
    </div>`;
  $("scope-groups").style.cssText = "display:flex;flex-direction:column;gap:var(--space-24)";

  /* ── 브리프 요약 ── */
  const tok = (t, accent) => `<span class="contact-tok${accent ? " contact-tok--accent" : ""}">${esc(t)}</span>`;
  const empty = (t) => `<span class="contact-empty">${t}</span>`;
  function renderSum() {
    const short = (s) => s.slice(s.indexOf(" · ") + 3);
    const sv = [...state.services].map(short);
    const other = $("f-other").value.trim();
    $("sum-services").innerHTML = sv.length || other ? sv.map((s) => tok(s, true)).join("") + (other ? `<span class="contact-tok contact-tok--text" title="${esc(other)}">${esc(other)}</span>` : "") : empty("선택된 항목이 없습니다");
    const sc = SCOPE.filter((g) => state.scope[g.id]).map((g) => tok(state.scope[g.id]));
    if (!$("rfp").hidden) {
      const d = $("f-deadline").value, f = $("f-rfp").files[0];
      if (d) sc.push(tok(`마감 ${d.slice(5).replace("-", "/")}`));
      if (f) sc.push(`<span class="contact-tok contact-tok--text" title="${esc(f.name)}">RFP · ${esc(f.name)}</span>`);
    }
    $("sum-scope").innerHTML = sc.length ? sc.join("") : empty("선택된 항목이 없습니다");
    SERVICES.forEach((g) => { const n = [...state.services].filter((s) => s.startsWith(g.label + " · ")).length; $("cnt-" + g.id).textContent = n ? `${n}개 선택` : ""; });
  }

  /* 고른 칩이 왼쪽 브리프로 날아가는 연출 */
  function fly(fromEl, text, target) {
    if (reduce || matchMedia("(max-width: 760px)").matches) return;
    const a = fromEl.getBoundingClientRect(), b = target.getBoundingClientRect();
    const f = document.createElement("span");
    f.className = "contact-fly"; f.textContent = text;
    dialog.appendChild(f);
    const d = dialog.getBoundingClientRect();
    f.style.left = `${a.left - d.left}px`; f.style.top = `${a.top - d.top + a.height / 2 - 12}px`;
    f.style.position = "absolute";
    const dx = b.left - a.left + 8, dy = b.top + b.height / 2 - (a.top + a.height / 2);
    f.animate([{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${dx * 0.6}px, ${dy * 0.6 - 30}px) scale(0.9)`, opacity: 1, offset: 0.6 }, { transform: `translate(${dx}px, ${dy}px) scale(0.6)`, opacity: 0 }], { duration: 620, easing: "cubic-bezier(.2,.7,.2,1)" }).onfinish = () => f.remove();
  }
  const pop = (el) => { el.classList.remove("is-pop"); void el.offsetWidth; el.classList.add("is-pop"); };

  stage.addEventListener("click", (e) => {
    const c = e.target.closest(".contact-chip");
    if (!c) return;
    if (c.dataset.svc) {
      const on = c.getAttribute("aria-pressed") !== "true";
      c.setAttribute("aria-pressed", on);
      on ? state.services.add(c.dataset.svc) : state.services.delete(c.dataset.svc);
      pop(c);
      if (on) fly(c, c.textContent.replace("✓", "").trim(), $("sum-services"));
    } else if (c.dataset.scope) {
      const g = c.dataset.scope;
      c.parentElement.querySelectorAll(".contact-chip").forEach((x) => { const me = x === c; x.setAttribute("aria-checked", me); x.tabIndex = me ? 0 : -1; });
      const changed = state.scope[g] !== c.dataset.v;
      state.scope[g] = c.dataset.v;
      pop(c);
      if (changed) fly(c, c.dataset.v, $("sum-scope"));
      if (g === "method") toggleRfp();
    }
    renderSum(); update();
  });
  /* 라디오 그룹 화살표 이동 */
  stage.addEventListener("keydown", (e) => {
    const c = e.target.closest("[role=radio]");
    if (!c || !["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    const all = [...c.parentElement.children], i = all.indexOf(c);
    const n = all.at((i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1)) % all.length);
    n.focus(); n.click();
  });

  /* 경쟁 PT · 입찰일 때만 마감일과 RFP 칸이 나타나요 */
  function toggleRfp() {
    const box = $("rfp"), on = ["경쟁 PT", "입찰"].includes(state.scope.method);
    if (on && box.hidden) { box.hidden = false; if (!reduce) box.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "ease-out" }); }
    else if (!on) box.hidden = true;
  }
  $("f-rfp").addEventListener("change", (e) => {
    const f = e.target.files[0], n = $("rfp-name");
    if (!f) { n.textContent = "PDF, DOC, HWP, PPT, ZIP · 최대 20MB"; return; }
    if (f.size > 20 * 1024 * 1024) { e.target.value = ""; n.textContent = "20MB 이하 파일만 첨부할 수 있습니다."; return; }
    n.textContent = f.name; renderSum();
  });
  $("f-deadline").addEventListener("change", renderSum);

  /* ── 입력 확인 ── */
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  const phoneOk = (v) => !v || /^[0-9+\-\s()]{8,}$/.test(v);
  const touched = new Set();
  function fieldMsg(id, msg) {
    const input = $("f-" + id), m = $("m-" + id);
    const show = touched.has(id) && msg;
    input.setAttribute("aria-invalid", show ? "true" : "false");
    if (m) m.textContent = show ? msg : "";
    if (m) input.setAttribute("aria-describedby", "m-" + id);
  }
  function check(step) {
    if (step === 0) return state.services.size || $("f-other").value.trim() ? "" : "서비스를 1개 이상 선택하거나 직접 입력해 주세요.";
    if (step === 1) { const left = SCOPE.filter((g) => !state.scope[g.id]).map((g) => g.sub); return left.length ? `${left.join(", ")}을(를) 선택해 주세요.` : ""; }
    if (step === 2) {
      const v = (id) => $("f-" + id).value.trim();
      const errs = { company: v("company") ? "" : "회사 또는 기관명을 입력해 주세요.", name: v("name") ? "" : "이름을 입력해 주세요.", email: !v("email") ? "이메일을 입력해 주세요." : emailOk(v("email")) ? "" : "올바른 이메일 형식이 아닙니다.", phone: phoneOk(v("phone")) ? "" : "올바른 전화번호 형식이 아닙니다." };
      Object.entries(errs).forEach(([k, m]) => fieldMsg(k, m));
      const first = Object.values(errs).find(Boolean);
      if (first) return first;
      return $("f-agree").checked ? "" : "개인정보 수집·이용에 동의해 주세요.";
    }
    return "";
  }
  /* 단계별 게이지: 고르거나 입력할 때마다 차요 */
  function fill(i) {
    if (i === 0) { const hit = SERVICES.filter((g) => [...state.services].some((s) => s.startsWith(g.label + " · "))).length + ($("f-other").value.trim() ? 1 : 0); return hit / (SERVICES.length + 1); }
    if (i === 1) return SCOPE.filter((g) => state.scope[g.id]).length / SCOPE.length;
    if (i === 2) { const v = (id) => $("f-" + id).value.trim(); const parts = [v("company"), v("name"), v("position"), v("phone") && phoneOk(v("phone")), emailOk(v("email")), $("f-agree").checked]; return parts.filter(Boolean).length / parts.length; }
    return 1;
  }
  function gauge() {
    $("prog").querySelectorAll("li").forEach((li, i) => li.style.setProperty("--fill", state.step >= TOTAL ? 1 : fill(i)));
  }
  function update() {
    gauge();
    const msg = check(state.step);
    $("next").setAttribute("aria-disabled", msg ? "true" : "false");
    $("hint").textContent = msg ? msg : state.step === TOTAL - 1 ? "왼쪽 요약 내용을 확인한 후 문의를 접수해 주세요." : "다음 단계로 진행해 주세요.";
  }
  ["f-company", "f-name", "f-position", "f-phone", "f-email", "f-other", "f-agree"].forEach((id) => {
    $(id).addEventListener("input", () => { if (id === "f-other") $("other-count").textContent = `${$(id).value.length} / 500`; renderSum(); update(); });
    $(id).addEventListener("blur", () => { touched.add(id.slice(2)); update(); });
  });

  /* ── 단계 이동 ── */
  function go(to, dir) {
    steps.forEach((s, i) => { s.hidden = i !== to; s.classList.remove("is-in-next", "is-in-prev"); });
    const cur = steps[to];
    if (!reduce) cur.classList.add(dir < 0 ? "is-in-prev" : "is-in-next");
    state.step = to;
    stage.scrollTop = 0;
    $("prog").querySelectorAll("li").forEach((li, i) => { li.classList.toggle("is-now", i === to); li.classList.toggle("is-done", i < to); li.setAttribute("aria-current", i === to ? "step" : "false"); });
    /* 3단계에서는 왼쪽 브리프가 '보내기 전 확인' 역할을 해요 */
    gauge();
    $("brief-foot").textContent = to >= TOTAL - 1 ? "수정이 필요한 경우 상단의 단계를 선택해 주세요." : "작성 중인 내용은 창을 닫기 전까지 유지됩니다.";
    $("prev").hidden = to === 0 || to >= TOTAL;
    $("next").innerHTML = to === TOTAL - 1 ? `문의 접수 <span class="contact-arrow" aria-hidden="true">↗</span>` : `다음 <span class="contact-arrow" aria-hidden="true">→</span>`;
    dlg.classList.toggle("is-done", to >= TOTAL);
    const h = cur.querySelector("h3"); if (h) h.focus({ preventScroll: true });
    if (to < TOTAL) update();
  }
  $("next").addEventListener("click", () => {
    if (state.step === 2) ["company", "name", "email", "phone"].forEach((k) => touched.add(k));
    const msg = check(state.step);
    if (msg) { const h = $("hint"); h.textContent = msg; h.classList.remove("is-shake"); void h.offsetWidth; h.classList.add("is-shake"); stage.querySelector('[aria-invalid="true"]')?.focus(); return; }
    if (state.step === TOTAL - 1) return submit();
    go(state.step + 1, 1);
  });
  /* 접수 데이터: 나중에 이메일 템플릿에서 이 묶음을 그대로 씁니다 */
  function collect() {
    const v = (id) => $("f-" + id).value.trim();
    const rfp = $("f-rfp").files[0];
    return {
      services: [...state.services],
      other: v("other"),
      scope: Object.fromEntries(SCOPE.map((g) => [g.id, state.scope[g.id] || ""])),
      bid: $("rfp").hidden ? null : { deadline: $("f-deadline").value, rfp: rfp ? rfp.name : "" },
      contact: { company: v("company"), name: v("name"), position: v("position"), phone: v("phone"), email: v("email") },
      agree: $("f-agree").checked,
      sentAt: new Date().toISOString(),
    };
  }

  /* 문의 접수: 메일 발송 API로 보냅니다.
   * 지금은 발송 API가 없어 성공 처리만 합니다. */
  let sending = false;
  async function submit() {
    if (sending) return;
    sending = true;
    const btn = $("next"), prev = $("prev");
    btn.setAttribute("aria-busy", "true"); btn.innerHTML = `<span class="contact-spin" aria-hidden="true"></span> 접수 중`;
    prev.disabled = true; $("hint").textContent = "문의 내용을 전송하고 있습니다.";
    const data = collect(); /* TODO(메일 템플릿 작업): data를 발송 API로 보내고, 결과에 따라 성공/실패 처리 */
    await new Promise((r) => setTimeout(r, reduce ? 300 : 1200));
    sending = false; btn.removeAttribute("aria-busy"); prev.disabled = false;
    const failed = false; /* 발송 API 연결 후 실제 결과로 바꿉니다 */
    if (failed) {
      btn.innerHTML = `다시 시도 <span class="contact-arrow" aria-hidden="true">↻</span>`;
      const h = $("hint"); h.textContent = "전송에 실패했습니다. 잠시 후 다시 시도해 주세요. 입력하신 내용은 그대로 남아 있습니다.";
      h.classList.remove("is-shake"); void h.offsetWidth; h.classList.add("is-shake");
      return;
    }
    $("done-text").textContent = `${$("f-name").value.trim()}님, 내용을 검토한 후 ${$("f-email").value.trim()}로 회신드리겠습니다.`;
    go(TOTAL, 1);
  }
  $("prev").addEventListener("click", () => go(state.step - 1, -1));
  $("prog").addEventListener("click", (e) => { const li = e.target.closest("li"); if (li && +li.dataset.i < state.step && state.step < TOTAL) go(+li.dataset.i, -1); });
  stage.addEventListener("submit", (e) => e.preventDefault());
  stage.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("input:not([type=checkbox])")) { e.preventDefault(); $("next").click(); } });

  /* ── 열고 닫기 (Dialog 계약: ×, Esc, 바깥 누르기) ── */
  const dirty = () => state.services.size || Object.keys(state.scope).length || stage.querySelector("input:not([type=checkbox]), textarea") && [...stage.querySelectorAll("input:not([type=checkbox]), textarea")].some((i) => i.value.trim());
  function reset() {
    state.services.clear(); state.scope = {}; touched.clear();
    stage.reset();
    stage.querySelectorAll("[aria-pressed]").forEach((c) => c.setAttribute("aria-pressed", "false"));
    stage.querySelectorAll("[role=radio]").forEach((c) => { c.setAttribute("aria-checked", "false"); c.tabIndex = c.previousElementSibling ? -1 : 0; });
    stage.querySelectorAll("[aria-invalid]").forEach((c) => c.setAttribute("aria-invalid", "false"));
    stage.querySelectorAll(".contact-msg").forEach((m) => (m.textContent = ""));
    $("other-count").textContent = "0 / 500";
    $("rfp").hidden = true; $("rfp-name").textContent = "PDF, DOC, HWP, PPT, ZIP · 최대 20MB";
    renderSum(); go(0, 1);
  }
  function open(from) {
    opener = from || document.activeElement;
    if (dialog.open) return;
    dialog.showModal();
    if (state.step >= TOTAL) reset(); else go(state.step, 1);
  }
  function close(force) {
    if (!force && state.step < TOTAL && dirty()) { $("confirm").hidden = false; $("confirm-stay").focus(); return; }
    $("confirm").hidden = true;
    const done = () => { dialog.classList.remove("is-closing"); dialog.close(); if (state.step >= TOTAL || force) reset(); opener?.focus?.(); };
    if (reduce) return done();
    dialog.classList.add("is-closing");
    setTimeout(done, 180);
  }
  $("open-dialog").addEventListener("click", (e) => open(e.currentTarget));
  $("close-dialog").addEventListener("click", () => close());
  $("done-close").addEventListener("click", () => close(true));
  $("confirm-stay").addEventListener("click", () => { $("confirm").hidden = true; $("close-dialog").focus(); });
  $("confirm-leave").addEventListener("click", () => close(true));
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); if (!$("confirm").hidden) { $("confirm").hidden = true; return; } close(); });
  dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });
  /* 헤더의 Contact Us를 누르면 이 화면에서 바로 팝업이 열려요 */
  /* 헤더의 Contact 버튼, 레일(LNB)·탭바의 Contact 메뉴를 누르면 지금 화면 위에 팝업이 열려요 */
  document.addEventListener("click", (e) => {
    const a = e.target.closest('.r4-contact, [data-route="contact"]');
    if (!a || dialog.contains(a)) return;
    e.preventDefault(); open(a);
  });

  renderSum(); go(0, 1);
  /* Contact 메뉴에 들어오면 바로 레이어 팝업으로 열려요. 닫으면 아래 화면에서 다시 열 수 있어요. */
  open($("open-dialog"));
}
