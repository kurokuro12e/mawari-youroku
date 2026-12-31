// 版の日付（日本時間）。はじまりの画面に出し、どの版で遊んでいるか分かるようにする
const d = new Date(Date.now() + 9 * 3600e3), two = (n) => String(n).padStart(2, '0');
export default { build: { outDir: process.env.DIST || 'dist' }, define: { __BUILT__: JSON.stringify(`${d.getUTCMonth() + 1}月${d.getUTCDate()}日 ${two(d.getUTCHours())}:${two(d.getUTCMinutes())} の版`) } };
