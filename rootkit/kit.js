/*
 * ROOTKIT 키트 견본 목록 — 담당 혜린
 *
 * ⚠ 임시 값입니다. 이 웹사이트의 디자인시스템이 아니라, ROOTKIT 페이지가 소개하는
 *   ROOT4 자체 디자인시스템의 견본 목록입니다. 디자인시스템이 확정되면 kit.css와 이 파일만 바꿉니다.
 *
 * - 색 값은 여기 적지 않습니다. 변수 이름만 적고, 실제 값은 kit.css에서 읽어 보여 줍니다.
 * - 숫자(간격, 버튼 크기)는 kit.css와 같아야 합니다.
 */
window.ROOTKIT_KIT = {
  name: "ROOTKIT",
  version: "v0.1 · 임시 견본",

  /* Playground 선택지 */
  themes: [
    { id: "violet", label: "Violet" },
    { id: "ocean", label: "Ocean" },
    { id: "forest", label: "Forest" },
    { id: "ember", label: "Ember" }
  ],
  types: [
    { id: "filled", label: "Filled" },
    { id: "outlined", label: "Outlined" },
    { id: "text", label: "Text" }
  ],
  sizes: [
    { id: "s", label: "Small", height: 32, paddingX: 12 },
    { id: "m", label: "Medium", height: 40, paddingX: 16 },
    { id: "l", label: "Large", height: 48, paddingX: 24 }
  ],
  radii: [
    { id: "sharp", label: "Sharp", value: 0 },
    { id: "rounded", label: "Rounded", value: 8 },
    { id: "pill", label: "Pill", value: 999 }
  ],
  states: [
    { id: "default", label: "Default" },
    { id: "hover", label: "Hover" },
    { id: "active", label: "Active" },
    { id: "disabled", label: "Disabled" }
  ],
  /* Playground 02 Card: 정렬 · 버튼 너비 */
  aligns: [
    { id: "left", label: "Left" },
    { id: "center", label: "Center" }
  ],
  buttonWidths: [
    { id: "fill", label: "Fill" },
    { id: "fixed", label: "Fixed" },
    { id: "hug", label: "Hug" }
  ],
  buttonFixedWidth: 160,

  /* 간격 단계: 슬라이더는 이 값에만 멈춥니다 */
  spacing: [4, 8, 12, 16, 20, 24, 32, 40, 48],

  /* Playground 01 Grid: 휴대폰 화면을 나누는 바탕 */
  grid: {
    columns: [
      { id: "4", label: "4 Columns" },
      { id: "6", label: "6 Columns" }
    ],
    margins: [8, 12, 16, 20, 24, 32],
    gutters: [4, 8, 12, 16, 20, 24]
  },

  /* Playground 03 Screen: 카드 배열 */
  layouts: [
    { id: "list", label: "리스트" },
    { id: "scroll", label: "가로 스크롤" }
  ],
  headers: [
    { id: "greeting", label: "인사말" },
    { id: "banner", label: "배너" },
    { id: "compact", label: "간결" }
  ],
  navs: [
    { id: "tabbar", label: "탭바" },
    { id: "fab", label: "플로팅 버튼" }
  ],

  /* Playground 03–04: 홈 화면 견본 내용 (임시)
   * 홈 화면은 "ROOTKIT 가이드" 앱입니다. 카드 하나 = 규칙 하나이고,
   * 04에서 카드를 누르면 그 규칙을 고른 값·장점·쓰임과 함께 보여 줍니다. */
  home: {
    greeting: "ROOTKIT 가이드",
    title: "규칙으로 만든\n오늘의 화면",
    banner: { eyebrow: "ROOTKIT v0.1", title: "값 몇 개로\n만든 화면이에요" },
    searchPlaceholder: "규칙 검색",
    sectionTitle: "이 화면을 만든 규칙",
    empty: "찾는 규칙이 없어요.",
    categories: ["전체", "Foundation", "Component", "Layout"],
    cardAction: "자세히 보기",
    /* 카드: 배지 → 타이틀 → 서브타이틀 → 이미지 → 버튼 */
    items: [
      { id: "grid", cat: "Foundation", title: "Grid", desc: "화면을 나누는 바탕이에요." },
      { id: "card", cat: "Component", title: "Card", desc: "내용을 담는 기본 단위예요." },
      { id: "screen", cat: "Layout", title: "Screen", desc: "카드를 배열해 화면을 만들어요." },
      { id: "color", cat: "Foundation", title: "Color", desc: "테마 하나로 전체 색을 바꿔요." }
    ],
    tabs: ["홈", "규칙", "알림", "내 정보"]
  },

  defaults: {
    cols: "4",
    margin: 12,
    gutter: 8,
    layout: "list",
    header: "greeting",
    nav: "tabbar",
    type: "filled",
    size: "m",
    radius: "rounded",
    theme: "violet",
    state: "default",
    align: "left",
    buttonWidth: "hug",
    cardPadding: 24,
    gap: 12,
    buttonPadding: 16
  }
};
