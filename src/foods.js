// 戦いの中で妖にあげる食べもの。絵はその場で描くオリジナル
const svg = (x) => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="#2a1626" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${x}</svg>`;
export const FOOD_ART = {
  dango: svg('<path d="M9 40 39 9" stroke="#8a5a34" stroke-width="4"/><circle cx="16" cy="33" r="7.500" fill="#8fd06a"/><circle cx="25" cy="24" r="7.500" fill="#b8e39a"/><circle cx="34" cy="15" r="7.500" fill="#8fd06a"/>'),
  imo: svg('<path d="M7 30c0-12 13-20 24-19 8 1 11 8 7 15-5 9-15 13-23 13-5 0-8-4-8-9z" fill="#a8447a"/><path d="M24 12c7-3 15 0 15 7 0 5-4 11-9 14-6-4-9-13-6-21z" fill="#ffd257"/><path d="M14 8c-2 3 2 4 0 7M22 4c-2 3 2 4 0 6" stroke="#fff" />'),
  niboshi: svg('<circle cx="24" cy="24" r="18" fill="#e8b45e"/><path d="M12 24c5-7 14-7 19 0-5 7-14 7-19 0zM31 24l6-5v10z" fill="#9fc3dc"/><circle cx="17" cy="23" r="1.300" fill="#2a1626"/>'),
  ringo: svg('<path d="M24 32v13" stroke="#8a5a34" stroke-width="4"/><circle cx="24" cy="20" r="15" fill="#e2352f"/><path d="M9 21c4 5 8-1 12 3s8-3 18-3" stroke="#ff8a6a"/><path d="M15 14c1-3 3-4 6-5" stroke="#fff"/>'),
};
