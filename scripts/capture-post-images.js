/*
 * Archive 제작기 글(project-story-04)에 쓰는 사이트 화면 캡처를 다시 만듭니다.
 * 헤드리스 Chrome을 CDP로 직접 움직여 폭 1280 · 1.6배로 캡처합니다. (puppeteer 없이)
 *
 * 쓰는 법: 로컬 서버(bun scripts/serve.js)를 켠 뒤
 *   bun scripts/capture-post-images.js        → archive/post/assets/ 에 저장
 * 필요한 것: macOS의 Google Chrome
 */
const OUT = process.argv[2] || new URL("../archive/post/assets", import.meta.url).pathname;
const PROFILE = "/tmp/root4-capture-profile";
const BASE = "http://localhost:4173";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9333;
const W = 1280, H = 800, DPR = 1.6;
/* ONLY=sim bun scripts/capture-post-images.js → 그 장면만 다시 캡처 (board · tall · enter · prompt · sim) */
const ONLY = process.env.ONLY;
const want = (k) => !ONLY || ONLY.split(",").includes(k);

const proc = Bun.spawn([CHROME, "--headless=new", `--remote-debugging-port=${PORT}`, "--user-data-dir=" + PROFILE, "--hide-scrollbars", "--no-first-run", "about:blank"], { stderr: "ignore", stdout: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ver;
for (let i = 0; i < 50; i++) { try { ver = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); if (ver.length) break; } catch (e) {} await sleep(200); }
const page = ver.find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const events = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } else events.push(d); };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); }).then((d) => { if (d.error) throw new Error(method + ": " + d.error.message); return d.result; });
const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result.value;

await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: DPR, mobile: false });

async function go(path, theme) {
  await send("Page.navigate", { url: BASE + "/projects/" });
  await sleep(300);
  await ev(`localStorage.setItem('root4-theme', '${theme || "light"}'); true`);
  await send("Page.navigate", { url: BASE + path });
  await sleep(3800);
}
async function shot(name, clip, quality = 82) {
  const r = await send("Page.captureScreenshot", { format: "jpeg", quality, captureBeyondViewport: !!clip && clip.height > H, clip: clip ? { ...clip, scale: 1 } : undefined });
  await Bun.write(`${OUT}/${name}.jpg`, Buffer.from(r.data, "base64"));
  console.log("saved", name, clip ? `${clip.width}x${clip.height}` : "viewport");
}
/* 긴 캡처용: 화면 높이(svh)에 묶인 크기를 고정 px로, 나타나기 효과는 다 보이게 */
const FREEZE = `(() => { const s = document.createElement('style'); s.textContent = \`
  .projects-overview{min-height:${H - 56}px!important}
  .projects-stage-track{height:auto!important}
  .projects-stage{position:relative!important;top:0!important;height:${H - 56}px!important}
  .projects-stage-main{clip-path:none!important}
  .projects-stage-side{display:none!important}
  .projects-stage-caption{opacity:1!important}
  .projects-quote{height:${Math.round(H * 0.7)}px!important}
  .projects-cover{display:none!important}
  .projects-intro,.projects-scene,.projects-next-card,.archive-reveal,.projects-overview{opacity:1!important;translate:none!important}
  .projects-split .projects-char{opacity:1!important;transform:none!important;filter:none!important;transition:none!important}
  *{animation-play-state:paused!important}
\`; document.head.appendChild(s); document.querySelectorAll('.projects-split,.projects-stage-caption').forEach(e=>e.classList.add('is-typed','is-on')); window.scrollTo(0,0); return true; })()`;

async function tall(name, path, maxH, theme) {
  await go(path, theme);
  await ev(FREEZE); await sleep(800);
  const h = await ev(`Math.min(document.documentElement.scrollHeight, ${maxH})`);
  await shot(name, { x: 0, y: 0, width: W, height: h }, 78);
}

const HIDE_CHROME = `(() => { const s=document.createElement("style"); s.textContent=".projects-bar,.projects-toc,.r4-header,.r4-rail,.team-prompt{visibility:hidden!important}"; document.head.appendChild(s); return true })()`;
const ONLY_CHROME = `(() => { const s=document.createElement("style"); s.textContent="html,body{background:transparent!important} body > *:not(.r4-header):not(.r4-rail):not(.projects-bar):not(.projects-toc){visibility:hidden!important} .projects-cover{display:none!important}"; document.head.appendChild(s); window.scrollTo(0,0); return true })()`;
async function tall2(name, path, maxH) {
  await go(path, "light");
  await ev(FREEZE); await ev(HIDE_CHROME); await sleep(800);
  const h = await ev(`Math.min(document.documentElement.scrollHeight, ${maxH})`);
  await shot(name, { x: 0, y: 0, width: W, height: h }, 80);
  // 고정된 부분(상단 바·목차 / 헤더·레일)만 투명 PNG로
  await go(path, "light");
  await ev(FREEZE); await ev(ONLY_CHROME); await sleep(800);
  await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  const r = await send("Page.captureScreenshot", { format: "png" });
  await Bun.write(`${OUT}/${name}-chrome.png`, Buffer.from(r.data, "base64"));
  await send("Emulation.setDefaultBackgroundColorOverride", {});
  console.log("saved", name, h, "+ chrome");
}

// 1. 보드: 프로젝트 카드만 (제목·칩·줌·힌트·커서·캐릭터·질문 카드는 숨김). 커서는 글에서 따로 움직입니다.
async function board(name, theme) {
  await send("Emulation.setDeviceMetricsOverride", { width: 1680, height: 1050, deviceScaleFactor: DPR, mobile: false });
  await go("/projects/", theme);
  const rect = await ev(`(() => {
    const st = document.createElement("style");
    st.textContent = "#projects .project-head,#projects .filters,#projects .presence-info,#projects .project-prompt,#projects .anchor-results,.canvas-hint,.zoom,.presence-layer,.delivery-screen-overlay,.studio-companion,.prompt-node,.stage .cursor,.cursor{display:none!important} #world .node{opacity:1!important;visibility:visible!important}";
    document.head.appendChild(st);
    // 아직 도착 전(pending-drop)이거나 흐려진 카드도 모두 보이게
    document.querySelectorAll("#world .node").forEach(n => { n.classList.remove("pending-drop", "review-dim", "anchor-muted", "anchor-focus"); n.inert = false; });
    const world = document.getElementById("world"), canvas = document.getElementById("canvas");
    const items = [...world.querySelectorAll(".node,.projects-extra")].filter(e => e.offsetWidth);
    const L = Math.min(...items.map(e => e.offsetLeft)), T = Math.min(...items.map(e => e.offsetTop));
    const R = Math.max(...items.map(e => e.offsetLeft + e.offsetWidth)), B = Math.max(...items.map(e => e.offsetTop + e.offsetHeight));
    const cr = canvas.getBoundingClientRect(), pad = 72;
    scale = Math.min((cr.width - pad * 2) / (R - L), (cr.height - pad * 2) / (B - T));
    x = (cr.width - (R - L) * scale) / 2 - L * scale;
    y = (cr.height - (B - T) * scale) / 2 - T * scale;
    transform();
    return { x: cr.left, y: cr.top, width: cr.width, height: cr.height };
  })()`);
  await sleep(1200);
  await shot(name, rect, 88);
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: DPR, mobile: false });
}
if (want("board")) { await board("board-canvas", "light"); await board("board-canvas-dark", "dark"); }

// 3. 길게 스크롤되는 화면들 (본문 + 고정 부분)
if (want("tall")) await tall2("scroll-detail-13", "/projects/detail/?p=13", 3600);
if (want("tall")) await tall2("scroll-rootkit", "/rootkit/", 3200);
if (want("tall")) await tall2("scroll-about", "/about/", 2600);
if (want("tall")) await tall2("scroll-archive", "/archive/", 2400);


// 5. 상세 진입 영상용: 보드 화면(카드 09 위치 기록) + 진입한 상세 첫 화면
async function enterShots() {
  await go("/projects/", "light");
  const card = await ev(`(async () => {
    document.querySelectorAll("#world .node").forEach(n => n.classList.remove("pending-drop", "review-dim", "anchor-muted", "anchor-focus"));
    const st = document.createElement("style"); st.textContent = "#world .node{opacity:1!important}"; document.head.appendChild(st);
    try { setReviewPaused(true); } catch (e) {}
    document.getElementById("reset").click();
    await new Promise(r => setTimeout(r, 900));
    const r = document.querySelectorAll("#world .node")[8].getBoundingClientRect();
    return { l: r.left / innerWidth, t: r.top / innerHeight, w: r.width / innerWidth, h: r.height / innerHeight };
  })()`);
  await sleep(500);
  await shot("enter-board", null, 85);
  console.log("card09 (post.js enter.card 에 넣는 값)", JSON.stringify(card));
  await go("/projects/detail/?p=09", "light");
  await sleep(1500);
  await shot("enter-detail", null, 85);
}
if (want("enter")) await enterShots();

// 7. Projects 장면: 대화창에 질문을 입력해 대화에 참여 → 관련 프로젝트로 연결 → 하나를 골라 들어가기
async function promptScene() {
  await go("/projects/", "light");
  const q = "브랜드 리뉴얼 작업을 보고 싶어요";
  await ev(`(async () => {
    document.querySelectorAll("#world .node").forEach(n => n.classList.remove("pending-drop"));
    try { setReviewPaused(true); } catch (e) {}
    document.getElementById("reset").click();
    await new Promise(r => setTimeout(r, 900));
    return true;
  })()`);
  await shot("prompt-1", null, 82);
  const type = (t) => `(() => { const i = document.querySelector("#ask input"); i.focus(); i.value = ${JSON.stringify(t)}; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`;
  await ev(type(q.slice(0, 6))); await sleep(300); await shot("prompt-2", null, 82);
  await ev(type(q)); await sleep(300); await shot("prompt-3", null, 82);
  await ev(`(() => { const f = document.getElementById("ask"); f.requestSubmit(); return true; })()`);
  await sleep(1400); await shot("prompt-4", null, 82);
  await ev(`(() => { focusReview(8); return true; })()`);
  await sleep(1600); await shot("prompt-5", null, 82);
  await ev(`(async () => { showProject(8); await new Promise(r => setTimeout(r, 30)); document.getAnimations().forEach(a => { a.pause(); a.currentTime = 470; }); return true; })()`);
  await sleep(600); await shot("prompt-6", null, 82);
}
if (want("prompt")) await promptScene();


// 8. Playground 조작 영상: 커서가 슬라이더·칩을 차례로 조정하는 프레임 (도구 영역만 잘라서)
//    결과: sim-01.jpg … (콘솔에 찍히는 stage.frames 배열을 post.js에 옮깁니다: [파일, 시간ms, 단계])
/* RootKit Playground 4단계(Grid → Card → Screen → Prototype)를 커서가 직접 조작하는 장면.
 * 단계 전환 연출은 짧은 간격으로 여러 장 찍어 영상처럼 이어 붙입니다. 결과 frames는 post.js의 stage.frames에 붙여 넣습니다. */
async function simFrames() {
  await go("/rootkit/", "light");
  await ev(`(() => {
    ROOT4.immersive(true);
    const c = document.createElement("div");
    c.id = "sim-cursor";
    c.innerHTML = '<svg viewBox="0 0 24 30" width="22" height="28"><path d="M5 3.5C3.8 3 2.7 4 3 5.3l4.2 18c.3 1.4 2.2 1.7 2.8.3l3.2-7.2 7.6-2.7c1.4-.5 1.3-2.4-.1-2.9L5 3.5Z" fill="#303944" stroke="#fff" stroke-width="1.4"/></svg><i></i>';
    c.style.cssText = "position:fixed;z-index:99999;pointer-events:none;left:0;top:0;transform:translate(-4px,-3px);transition:left .18s ease,top .18s ease";
    const st = document.createElement("style");
    st.textContent = "#sim-cursor i{position:absolute;left:-10px;top:-10px;width:26px;height:26px;border-radius:50%;background:rgba(127,101,233,.28);opacity:0} #sim-cursor.press i{opacity:1}";
    document.head.appendChild(st); document.body.appendChild(c);
    window.__tool = document.querySelector("#rootkit-playground .rootkit-tool");
    window.__park = () => window.scrollTo(0, __tool.getBoundingClientRect().top + scrollY - 64);
    __park();
    const ctl = () => __tool.querySelector("[data-controls]");
    window.__at = (x, y, press) => { c.style.left = x + "px"; c.style.top = y + "px"; c.classList.toggle("press", !!press); };
    window.__center = (el, fx = 0.55, fy = 0.6) => { const r = el.getBoundingClientRect(); return [r.left + r.width * fx, r.top + r.height * fy]; };
    window.__show = (el) => { const box = ctl(); const sc = [box, ...box.querySelectorAll("*")].find(n => n.scrollHeight > n.clientHeight + 4 && getComputedStyle(n).overflowY !== "visible" && n.contains(el)); if (sc) { const r = el.getBoundingClientRect(), b = sc.getBoundingClientRect(); if (r.bottom > b.bottom - 24 || r.top < b.top + 24) sc.style.scrollBehavior = "auto"; sc.scrollTop += r.top - b.top - b.height * 0.5; } __park(); };
    window.__btn = (txt, nth = 0) => { const b = [...ctl().querySelectorAll("button")].filter(x => x.offsetParent && x.textContent.trim() === txt)[nth]; __show(b); return b; };
    window.__ranges = () => [...ctl().querySelectorAll("input[type=range]")].filter(r => r.offsetParent);
    window.__thumb = (i) => { const r = __ranges()[i]; __show(r); const b = r.getBoundingClientRect(); const f = (r.value - r.min) / (r.max - r.min); return [b.left + 8 + f * (b.width - 16), b.top + b.height / 2]; };
    window.__setRange = (i, v) => { const r = __ranges()[i]; r.value = v; r.dispatchEvent(new Event("input", { bubbles: true })); r.dispatchEvent(new Event("change", { bubbles: true })); };
    return true;
  })()`);
  await sleep(900);
  const clip = await ev(`(() => { const r = __tool.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }; })()`);
  const steps = [];
  let n = 0;
  async function snap(step, ms) {
    n++;
    const name = "sim-" + String(n).padStart(2, "0");
    const r = await send("Page.captureScreenshot", { format: "jpeg", quality: 80, clip: { ...clip, scale: 1 } });
    await Bun.write(`${OUT}/${name}.jpg`, Buffer.from(r.data, "base64"));
    steps.push([name + ".jpg", ms, step]);
  }
  async function frame(step, js, ms, settle = 300) {
    await ev(`(() => { ${js}; return true; })()`);
    await sleep(settle);
    await snap(step, ms);
  }
  /* 단계 전환: 누른 뒤 연출이 끝날 때까지 짧은 간격으로 여러 장 */
  async function transition(step, js, count, gap) {
    await ev(`(() => { ${js}; return true; })()`);
    for (let i = 0; i < count; i++) { await sleep(gap); await snap(step, gap + 40); }
    await sleep(500);
  }
  const click = (sel) => `const b = ${sel}; const [x, y] = __center(b); __at(x, y, true); b.click()`;

  // 1) Grid: 6열로 → Margin · Gutter 넓히기 → 카드 자리(+) 누르기
  await frame(0, `const [x, y] = __center(__btn("6 Columns")); __at(x - 120, y + 90)`, 700, 500);
  await frame(0, click(`__btn("6 Columns")`), 650);
  await frame(0, `const [x, y] = __thumb(0); __at(x, y, true)`, 420);
  for (const v of [2, 3]) await frame(0, `__setRange(0, ${v}); const [x, y] = __thumb(0); __at(x, y, true)`, 380);
  await frame(0, `const [x, y] = __thumb(1); __at(x, y, true)`, 420);
  for (const v of [2, 3]) await frame(0, `__setRange(1, ${v}); const [x, y] = __thumb(1); __at(x, y, true)`, 380);
  await frame(0, `const [x, y] = __center(__tool.querySelector(".rootkit-wire-cta"), .5, .5); __at(x, y)`, 650, 400);
  await transition(1, click(`__tool.querySelector(".rootkit-wire-cta")`), 9, 140);
  await sleep(600);

  // 2) Card: 테마 · 여백 · 버튼 모양 바꾸기 → 아래 + 자리 누르기
  await frame(1, `const [x, y] = __center(__btn("Ocean")); __at(x - 40, y + 60)`, 600, 400);
  await frame(1, click(`__btn("Ocean")`), 650);
  await frame(1, click(`__btn("Center")`), 650);
  await frame(1, `const [x, y] = __thumb(0); __at(x, y, true)`, 420);
  for (const v of [6, 7]) await frame(1, `__setRange(0, ${v}); const [x, y] = __thumb(0); __at(x, y, true)`, 380);
  await frame(1, `const b = __btn("Outlined"); const [x, y] = __center(b); __at(x + 40, y + 50)`, 600, 400);
  await frame(1, click(`__btn("Outlined")`), 650);
  await frame(1, click(`__btn("Pill")`), 650);
  await frame(1, click(`__btn("Large")`), 700);
  await frame(1, `__park(); const [x, y] = __center(__tool.querySelector(".rootkit-next-slot"), .5, .5); __at(x, y)`, 650, 400);
  await transition(2, click(`__tool.querySelector(".rootkit-next-slot")`), 11, 140);
  await sleep(600);

  // 3) Screen: 카드 배열 · 상단 영역 · 하단 메뉴 고르기 → ▶ 누르기
  await frame(2, `const [x, y] = __center(__btn("가로 스크롤")); __at(x - 60, y + 70)`, 600, 400);
  await frame(2, click(`__btn("가로 스크롤")`), 750);
  await frame(2, click(`__btn("배너")`), 750);
  await frame(2, click(`__btn("플로팅 버튼")`), 750);
  await frame(2, `__park(); const [x, y] = __center(__tool.querySelector(".rootkit-play"), .5, .5); __at(x, y)`, 650, 400);
  await transition(3, click(`__tool.querySelector(".rootkit-play")`), 10, 150);
  await sleep(900);

  // 4) Prototype: 완성된 화면에서 카드를 눌러 보기
  await frame(3, `const b = __tool.querySelector(".rootkit-home-card"); const [x, y] = __center(b); __at(x + 30, y + 50)`, 700, 500);
  await transition(3, click(`__tool.querySelector(".rootkit-home-card")`), 5, 160);
  await frame(3, `const [x, y] = __center(__tool.querySelector(".rootkit-phone"), .5, .2); __at(x + 160, y)`, 1600, 600);
  console.log("stage.frames =", JSON.stringify(steps));
  console.log("sim frames", steps.length, JSON.stringify(clip));
}
if (want("sim")) await simFrames();

ws.close(); proc.kill();
