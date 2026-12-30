# Mixamo受け渡し手順（主人公）

クラウド環境からMixamoへはつながらないため、アップロードと取得は作者側のAdobeアカウントで行う。

## 渡すファイル（自作モデル）
- `tools/blender/out/hero_tpose.fbx` … まずこれを使う。Tポーズ、1メッシュ、骨なし、テクスチャ込み、27,076面、身長 約1.09m（くせ毛込み）
- `tools/blender/out/hero_tpose_obj.zip` … FBXがうまく読めないときの予備（OBJ＋テクスチャ）

背中の巻物と背負いひもは、自動リグが腕や背骨と取り違えるのを避けるため外してある。戻ってきた骨の背中に、Blenderで付け直す。

## Mixamoでの操作
1. Upload Character で `hero_tpose.fbx` を読み込む。正面を向いていることを確認する。
2. 印を置く: あご=顔の下端、手首=袖口から出た腕と手の境、ひじ=袖の中ほど（肩と手首の中間）、ひざ=しま模様の袴の下のほう、股=袴の左右が分かれる所。Use Symmetry はオン。
3. 指の骨は「No Fingers」を選ぶ（指が短く、スマホでは見えないため）。
4. 動きを選んでダウンロードする。名前は候補なので、似た動きなら別のものでもよい。

| 保存する名前 | 用途 | 探す言葉の例 | In Place |
|---|---|---|---|
| `idle.fbx` | 待機 | Idle | - |
| `walk.fbx` | 歩く | Walking | オン |
| `run.fbx` | 走る | Running | オン |
| `attack.fbx` | 攻撃 | Attack / Slash | あればオン |
| `hit.fbx` | やられ | Hit Reaction | - |
| `victory.fbx` | 勝利 | Victory | - |

設定: Format = FBX Binary、30 fps、Keyframe Reduction = none。Skin は `idle.fbx` だけ With Skin、ほかは Without Skin。
腕が頭や胴にめり込むときは Character Arm-Space を広げる。

## 戻し方
- **リポジトリには入れない**（素材の再配布不可）。Claude Codeの会話にFBXを添付して渡す。
- 作業環境では、gitの対象外にしてある `mixamo/` に置いて使う。
- ゲーム用に変換した後のモデルをリポジトリに入れてよいかは、Mixamoの利用条件を確認してから決め、結果を `docs/design.md` に書く。確認が済むまでは入れない。

## 戻った後にすること
1. Mixamoの骨と重みを読み込み、頭・髪・袖の重みを点検して直す。
2. 巻物とひもを背中の骨に付ける。
3. 6つの動きをまとめて書き出し、仮の自作の動き（待機・歩き）と差し替える。
4. 動きごとのスクリーンショットを出して確認を得る。
