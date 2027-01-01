"""使う文字だけに絞った書体を作る。python tools/font.py 元の書体フォルダ
元: Google Fonts公式の M PLUS Rounded 1c（SIL Open Font License 1.1）"""
import re
import sys
from pathlib import Path

from fontTools import subset

root = Path(__file__).parent.parent
text = "".join(p.read_text("utf8") for p in [root / "index.html", *(root / "src").rglob("*.js")])
chars = set(re.sub(r"\s", "", text)) | {chr(c) for r in ((0x20, 0x7F), (0x3041, 0x30FF), (0xFF01, 0xFF5E), (0x3000, 0x3015)) for c in range(*r)}
(root / "public/fonts").mkdir(parents=True, exist_ok=True)
for name in ("Bold", "Black"):
    o = subset.Options(flavor="woff2", layout_features=["kern", "palt"])
    f = subset.load_font(f"{sys.argv[1]}/MPLUSRounded1c-{name}.ttf", o)
    s = subset.Subsetter(o)
    s.populate(text="".join(chars))
    s.subset(f)
    out = root / f"public/fonts/mawari-{name.lower()}.woff2"
    subset.save_font(f, str(out), o)
    print(out.name, out.stat().st_size // 1024, "KB")
