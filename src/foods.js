// 戦いの中で妖にあげる食べもの。絵はその場で描くオリジナル
const svg = (x) => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="#2a1626" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${x}</svg>`;
export const FOOD_ART = {
  dango: svg('<path d="M9 40 39 9" stroke="#8a5a34" stroke-width="4"/><circle cx="16" cy="33" r="7.500" fill="#8fd06a"/><circle cx="25" cy="24" r="7.500" fill="#b8e39a"/><circle cx="34" cy="15" r="7.500" fill="#8fd06a"/>'),
  imo: svg('<path d="M7 30c0-12 13-20 24-19 8 1 11 8 7 15-5 9-15 13-23 13-5 0-8-4-8-9z" fill="#a8447a"/><path d="M24 12c7-3 15 0 15 7 0 5-4 11-9 14-6-4-9-13-6-21z" fill="#ffd257"/><path d="M14 8c-2 3 2 4 0 7M22 4c-2 3 2 4 0 6" stroke="#fff" />'),
  niboshi: svg('<circle cx="24" cy="24" r="18" fill="#e8b45e"/><path d="M12 24c5-7 14-7 19 0-5 7-14 7-19 0zM31 24l6-5v10z" fill="#9fc3dc"/><circle cx="17" cy="23" r="1.300" fill="#2a1626"/>'),
  ringo: svg('<path d="M24 32v13" stroke="#8a5a34" stroke-width="4"/><circle cx="24" cy="20" r="15" fill="#e2352f"/><path d="M9 21c4 5 8-1 12 3s8-3 18-3" stroke="#ff8a6a"/><path d="M15 14c1-3 3-4 6-5" stroke="#fff"/>'),
};
// 食べもの以外の品物の絵
export const ITEM_ART = {
  ...FOOD_ART,
  kizu: svg('<path d="M17 6h14v7H17z" fill="#b97a45"/><path d="M19 13h10v5c7 2 10 8 10 14 0 8-6 11-15 11S9 40 9 32c0-6 3-12 10-14z" fill="#8fe0c8"/><path d="M10 31c4-3 9 3 14 0s9-2 14 0c1 8-5 12-14 12s-15-4-14-12z" fill="#35b090" stroke="none"/><path d="M24 25v12M18 31h12" stroke="#fff" stroke-width="5"/><path d="M19 13h10v5c7 2 10 8 10 14 0 8-6 11-15 11S9 40 9 32c0-6 3-12 10-14z"/>'),
  furin: svg('<path d="M24 3v7" stroke="#e2573f" stroke-width="4"/><path d="M8 25c0-10 7-16 16-16s16 6 16 16c0 2-1 3-3 3H11c-2 0-3-1-3-3z" fill="#bfeaff"/><path d="M12 21c5-5 9 2 13-2s7-1 11 1" stroke="#ff6a3a"/><path d="M24 28v6" stroke-width="2.500"/><path d="M19 34h10l2 11H17z" fill="#ff8a3a"/><path d="M15 16c1-2 3-3 5-4" stroke="#fff"/>'),
  andon: svg('<path d="M14 6h20M24 2v4" stroke="#6a4028" stroke-width="4"/><path d="M11 9h26l-3 28H14z" fill="#ffe9a8"/><path d="M24 17c5 5 6 8 4 12-2 3-6 3-8 0-2-4 1-6 4-12z" fill="#ff9a2a"/><path d="M10 9h28M13 38h22" stroke="#2f6ab0" stroke-width="5"/><path d="M24 41v5" stroke="#2f6ab0"/>'),
  kinoken: svg('<path d="M24 5v6" stroke="#e2573f" stroke-width="5"/><path d="M24 10c10 0 14 8 14 16 0 6 3 7 3 10H7c0-3 3-4 3-10 0-8 4-16 14-16z" fill="#ffc93a"/><path d="M10 27h28" stroke="#a86a12"/><path d="M24 30v7" stroke-width="4"/><circle cx="24" cy="40" r="4" fill="#e2573f"/><path d="M16 18c1-2 3-4 5-4" stroke="#fff"/>'),
  tabifuku: svg('<path d="M10 12c10-8 18 6 28-1M10 22c10-8 18 6 28-1M10 32c10-8 18 6 28-1" stroke="#2a1626" stroke-width="9"/><path d="M10 12c10-8 18 6 28-1" stroke="#ff6a5a" stroke-width="4.500"/><path d="M10 22c10-8 18 6 28-1" stroke="#ffd23f" stroke-width="4.500"/><path d="M10 32c10-8 18 6 28-1" stroke="#4fb8e8" stroke-width="4.500"/><circle cx="24" cy="38" r="6" fill="#7d62b8"/>'),
  hotaru: svg('<path d="M24 4v8" stroke="#7d62b8" stroke-width="4"/><circle cx="24" cy="27" r="15" fill="#2f7a6a"/><circle cx="24" cy="28" r="8.500" fill="#e9ff7a" stroke="none"/><circle cx="24" cy="28" r="4" fill="#fff" stroke="none"/><path d="M14 20c2-4 5-6 9-6" stroke="#fff"/>'),
  udewa: svg('<circle cx="24" cy="25" r="14" stroke="#2a1626" stroke-width="10"/><circle cx="24" cy="25" r="14" stroke="#f2b638" stroke-width="5"/><circle cx="24" cy="10" r="5" fill="#e2573f"/><circle cx="37" cy="32" r="4" fill="#fbeed0"/><circle cx="11" cy="32" r="4" fill="#fbeed0"/>'),
  soyokaze: svg('<path d="M9 42C9 20 20 7 40 6c0 18-8 30-25 31z" fill="#8fe0d8"/><path d="M9 42C15 28 24 18 35 11M18 27l-1-8M24 21v-7M22 31l9-1M28 24l8-2" stroke="#2f8f98"/>'),
};
