# Design QA: MEO予約希望・お問い合わせページ

## Comparison

- Source visual truth: `C:/Users/takus/Downloads/Codex 画像 2026年8月30日 20_00_23.png`
- Browser-rendered implementation: `C:/Users/takus/Downloads/hizakozou-main/tmp/reservation-desktop-v2.png`
- Mobile implementation: `C:/Users/takus/Downloads/hizakozou-main/tmp/reservation-mobile-v2.png`
- Updated mobile hero: `C:/Users/takus/Downloads/hizakozou-main/tmp/reservation-mobile-hero-v3.png`
- Updated mobile hero reference: `C:/Users/takus/AppData/Local/Temp/codex-clipboard-d5392c58-9186-4dd2-af0b-df0cbac0aaf9.png`
- Full-view comparison: `C:/Users/takus/Downloads/hizakozou-main/tmp/reservation-qa-full-v2.png`
- Focused hero comparison: `C:/Users/takus/Downloads/hizakozou-main/tmp/reservation-qa-hero-v2.png`
- Desktop viewport: 1440 × 1000 CSS px, device scale factor 1
- Mobile viewport: 390 × 844 CSS px, device scale factor 1
- Source pixels: 866 × 1815
- Desktop implementation pixels: 1425 × 2101（スクロールバーを除く全ページ）
- State: 初期表示、および未入力・返信方法・定休日の入力エラー表示

## Full-view comparison evidence

- ヘッダー、生成り色の2カラムヒーロー、緑を主色とした予約導線、確認事項、安心案内、フッターという情報構造を維持した。
- モックの外部予約システムカードは、実運用に合わせてページ内フォームへ置き換えた。LINEと電話は補助導線としてフォーム横に配置した。
- 実際の住所、電話番号、受付時間、定休日、初回時間・初回料金へ置き換えた。
- モックより全ページが長いのは、予約希望日時と連絡先をページ内で入力できるようにしたための意図的な差分である。

## Focused region comparison evidence

- ヒーローを同じ位置・同じ状態で比較し、左側の見出しと安心材料、右側の施術写真という構成、余白、生成り色と緑のバランスを確認した。
- モック内の人物写真を既存サイトの実写 `image/clinic-leg-treatment-hp.webp` に置き換え、引き伸ばしや不自然な切り抜きがないことを確認した。
- 見出しは既存サイトと同じ読みやすいゴシック系フォールバックを使用し、スマホで横方向にはみ出さないことを確認した。

## Findings and comparison history

- [P1 resolved] 初期版はフォームを最初から大きく表示し、モックの「3つの予約方法から選ぶ」構成と異なっていた。
  - Fix: Web・LINE・電話をモックに近い3段の選択カードへ変更し、Webフォームはボタンを押した後に開く構成へ変更した。
  - Post-fix evidence: `reservation-qa-full-v2.png` で、モックと実装のページ構成・密度・全体の長さが近づいたことを確認した。
- [P1 resolved] 初期版のヒーロー写真がスマホで画面の大部分を占めていた。
  - Fix: PCは写真を高さ360px、スマホは220pxに制限し、スマホでも左右の余白と角丸を残した。
  - Post-fix evidence: `reservation-mobile-v2.png` で、写真の直後に予約方法の見出しが自然に続き、横方向のはみ出しがないことを確認した。
- [P1 resolved] スマホ版で案内文と写真が縦に積まれ、参考画像よりヒーローが長く見えていた。
  - Fix: 680px以下では案内を左、写真を右に置くコンパクトな2カラムへ変更し、安心材料も3列に整理した。
  - Post-fix evidence: `reservation-mobile-hero-v3.png` で、ヒーロー全体237px、写真196px、水平オーバーフローなしを確認した。
- [P2 resolved] 電話番号が補足文と同じまとまりに見え、電話導線として目立ちにくかった。
  - Fix: 「受付 9:00〜19:00」を電話番号下から削除し、番号をPC 2.15rem、スマホ 1.82remへ拡大した。
  - Post-fix evidence: スマホ表示で電話番号の算出サイズ29.12px、表示文言が電話番号のみであることを確認した。
- [P2 resolved] メール返信を選択してもメールアドレスなしで進める状態だった。
  - Fix: メール返信選択時はメールアドレスを必須にし、該当欄へフォーカスするよう修正した。
  - Post-fix evidence: フォームを送信せず、エラーメッセージとフォーカス移動をブラウザで確認した。
- [P2 resolved] 定休日の日曜日を希望日に選択できた。
  - Fix: 日曜日を選んだ場合は送信を止め、月曜から土曜を案内するよう修正した。
  - Post-fix evidence: 2026-09-06を入力し、フォームが送信されずエラーになることを確認した。
- [P3] モックのイラスト付き相談枠は実在する代表写真へ変更した。ブランドの信頼性を優先した意図的な差分として許容する。

## Required fidelity surfaces

- Fonts and typography: 既存サイトのゴシック系フォント、太さ、行間を踏襲。PC・スマホとも見出しの折り返しに問題なし。
- Spacing and layout rhythm: PCは2カラム。スマホのヒーローは参考画像に合わせた2カラム、その他は1カラム。水平オーバーフローなし。フォームの入力間隔とタップ領域を確認済み。
- Colors and visual tokens: モックの深緑、生成り、白、電話のオレンジをCSS変数へ整理。文字コントラストを維持。
- Image quality and asset fidelity: 既存のWebP実写を原寸比のまま使用。ヒーローと代表写真に不自然な伸縮なし。
- Copy and content: 「予約確定」ではなく「予約希望」と明示。返信後に確定することを見出し下、送信ボタン下、確認事項に表示。

## Primary interactions tested

- 未入力送信時の必須エラーと先頭項目へのフォーカス
- メール返信選択時のメールアドレス必須化
- 日曜日選択時の定休日エラー
- LINE・電話リンクのURL・電話番号
- PC／スマホのレスポンシブ表示
- ブラウザコンソールエラーなし
- 外部送信先へテストデータは送信していない

## Remaining findings

- P0/P1/P2なし。外部送信の本番確認は、院へテスト通知を送ってよいタイミングで別途実施する。

final result: passed

---

# Design QA: Symptom Troubles Check Unification

## Comparison

- Reference: local temporary screenshot (not stored in the repository)
- Existing reference page: `symptoms/lower-back-pain.html`
- Representative implementation: `symptoms/frozen-shoulder.html`
- Additional mobile checks: `symptoms/plantar-fasciitis.html`, `symptoms/carpal-tunnel.html`
- Viewports checked: 390px, 521px, 768px, 1024px, 1440px
- Side-by-side evidence was reviewed during QA and removed with the temporary browser artifacts afterward.

## Findings

- The gray heading band, lower triangle, white list panel, border radius, and restrained shadow match the lower-back reference.
- Checkbox outlines, red check marks, red emphasized phrases, typography, and spacing remain consistent across the sampled pages.
- All sampled sections contain eight symptom-specific items and remain within their own width at every checked viewport.
- At 1024px, the existing lower-back page and sampled converted page both retain the same pre-existing 40px document overflow outside this section. The `#troubles` section itself does not overflow.
- No browser console warnings or errors were found.

## Result

Passed. No P0, P1, or P2 visual issues remain in the unified troubles sections.

---

# Design QA: Nine Knee Symptom Education Redesign

## Comparison

- Reference implementation: `symptoms/lower-back-pain.html`
- Representative redesigned pages:
  - `symptoms/knee-effusion.html`
  - `symptoms/knee-lateral-pain.html`
  - `symptoms/bowlegs-knee-pain.html`
  - `symptoms/ankle-stiffness-knee-pain.html`
- Viewports checked: 375px, 390px, 768px, 1024px, 1440px
- A same-viewport side-by-side comparison of the lower-back reference and knee-effusion implementation was reviewed during QA and removed with the temporary browser artifacts afterward.

## Findings

- All nine education blocks use the approved sequence of cause, four factors, four-step flow, recurring-load explanation, medical referral, assessment, three-step approach, LINE CTA, and individualized visit frequency.
- The new sections remain within their own viewport width at every checked breakpoint.
- At 375px and 390px, factors, symptom flow, assessment, and approach content stack into one readable column. The LINE CTA remains at least 69px high.
- At 768px and above, factor grids use two columns, symptom flows use four columns, and the approach uses three columns.
- Existing local illustrations and assessment photography resolve successfully. The assessment image uses native lazy loading, so it is not fetched until the reader approaches that section.
- No browser console errors or warnings were found.
- At 1024px, the existing shared `site-header-contact` block extends 55px beyond the document viewport. The same common-header behavior predates this redesign; each new education wrapper itself has matching client and scroll widths and does not add horizontal overflow.

## Result

Final result: passed. No P0, P1, or P2 issues were found in the redesigned education sections.

---

# Design QA: Lower Back Home Guide

## Comparison

- Source visual truth: `C:\Users\takus\AppData\Local\Temp\codex-clipboard-967f13b8-db2e-4aa6-a5d6-e883bcd1c351.png`
- Implementation route: `http://127.0.0.1:8765/symptoms/lower-back-pain.html`
- Final desktop screenshot: `C:\Users\takus\AppData\Local\Temp\lower-back-desktop-section-final-3.png`
- Final mobile screenshot: `C:\Users\takus\AppData\Local\Temp\lower-back-mobile-section-final-3.png`
- Final side-by-side comparison: `C:\Users\takus\AppData\Local\Temp\lower-back-design-comparison-final.png`
- Desktop viewport: 1208 × 776 CSS px at device density 1.
- Source pixels: 1208 × 776. Implementation component pixels: 1193 × 735 because the browser scrollbar occupies 15 px and the implemented section is shorter than the source canvas. It was normalized to 1208 × 776 with white padding only; content was not stretched.
- Mobile viewport: 390 × 844 CSS px at device density 1. The content capture is 375 × 1122 px after excluding the browser scrollbar.
- State: default/resting state, with the consultation link visible and enabled.

## Full-view Comparison Evidence

- The final comparison shows the same hierarchy as the source: centered title and lead, green action column, orange caution column, dividing rules, and a pale consultation strip.
- Desktop content width, two-column balance, vertical rhythm, and footer placement now closely follow the source while retaining the site's existing font and color tokens.
- At 390 px the two columns stack in reading order, the title breaks at the intended phrase boundary, and there is no horizontal overflow.

## Focused Region Evidence

- A separate focused crop was not required because the entire source is one component and all headings, body copy, icons, rules, and the footer CTA remain legible at the native 1208 × 776 comparison size.
- The final mobile component crop was reviewed separately to verify wrapping, spacing, CTA visibility, and responsive stacking.

## Comparison History

### Iteration 1

- [P2] The first implementation used the existing 864 px content width, making the two columns and footer visibly narrower than the source.
- [P2] The first title and body typography were smaller, and the footer fell below the 776 px comparison frame.
- Fixes: widened only this component to a 1080 px container, increased the title/body/icon scale, shortened explanatory copy, and tuned group/item padding so the footer remains part of the same visual unit.
- Post-fix evidence: `C:\Users\takus\AppData\Local\Temp\lower-back-design-comparison-final.png` shows the corrected proportions and no remaining P0, P1, or P2 mismatch.

## Required Fidelity Surfaces

- Fonts and typography: the site's existing Japanese system font stack is retained; weight, size, line height, and hierarchy now match the source closely. Mobile wrapping is intentional and phrase-safe.
- Spacing and layout rhythm: desktop uses two balanced columns and mobile uses one column. Borders, section gaps, footer spacing, and outer padding were verified visually.
- Colors and visual tokens: existing dark green, caution orange, muted body text, white background, and pale green footer treatment are preserved with sufficient contrast.
- Image quality and asset fidelity: this component contains no photography. Icons come from the existing Lucide library and render sharply at both breakpoints; no placeholder, emoji, CSS drawing, or inline handcrafted SVG was introduced.
- Copy and content: four concise, medically cautious items replace the longer five-card list. Medical restrictions continue to defer to the physician's instructions.

## Interaction and Runtime Checks

- Consultation link resolves to `../#contact`, is visible, and is enabled.
- Desktop and mobile layouts have no horizontal overflow.
- Browser console errors: none.
- Full automated test suite: passed.

## Follow-up Polish

- [P3] The exact icon metaphors differ slightly from the illustration-style source because the implementation intentionally reuses the site's established Lucide icon set.

final result: passed

---

## Additional QA: weekly discount capacity

# Discount banner design QA

final result: passed

## Target and evidence

Scope: the supplied discount-capacity banner adapted inside the existing hizakozou website. Source: `C:/Users/takus/AppData/Local/Temp/codex-clipboard-be137e49-bf26-44ba-b56a-d433153a0eb0.png` (998 x 148). The reference's 6 total / 2 remaining and November 10 deadline are replaced by the user's explicit weekly cap of 5 / remaining 3 and the current Sunday deadline of November 1. Those are intentional content changes.

The source and final screenshots were opened together in one comparison input, including the focused card and the surrounding page context. Final evidence in `C:/Users/takus/Downloads/hizakozou-main/output/new-article-20261031/`:

- `discount-proof-card.png`: final desktop campaign and price card, 1168 x 403, cropped from the actual in-app-browser screenshot using its recorded viewport coordinates.
- `discount-proof-full.png`: uncropped screenshot for that evidence.
- `discount-home-390-final.png`, `discount-home-768-final.png`, `discount-home-1440-final.png`.
- `discount-knee-390.png`, `discount-knee-768.png`, `discount-knee-1440.png`.
- `discount-home-booking-768.png`: narrow booking-column layout.

CSS viewports: 390/768/1440 x 1000. In-app capture includes the browser's scrollbar/frame scaling; the 1440 x 1000 view yielded 1425 x 990 pixels. The proof crop was scaled from the recorded geometry. Raw clip captures that did not honor the requested position were excluded from comparison.

## Findings and fixes

1. P1, fixed: existing home-page paragraph rules overrode the count's red color and type size. Scoped component rules now render the count in `rgb(213,43,21)` on both pages.
2. P2, fixed: the narrow tablet booking column broke the left-hand label into fragments. Booking columns use a vertical arrangement at narrow viewports. The extra “初回割引” prefix was moved into the explanatory note so “5名様限定” remains compact.
3. P2, fixed: the preview fragment originally targeted a hidden loading element. The homepage link now targets the always-present campaign section. The counter is shown only after usable display data is available.

## Required fidelity surfaces

- Fonts and typography: existing Japanese site fonts retained. Dark bold deadline and quota on the left, larger red remaining numeral on the right. Desktop uses an 82px numeral; mobile uses 46px in the main banner. Narrow booking-column adaptations preserve readability.
- Spacing and layout rhythm: reference's left details / centered arrow / right count retained in the main banner, with the site's existing card padding and a small explanatory line. No overflow at any checked width. Narrow booking fields stack intentionally.
- Colors and tokens: warm near-white panel, dark text, red count; surrounding green clinic style retained. No fabricated scarcity animation.
- Image quality and assets: existing clinic photos and pricing artwork unchanged. Arrow uses the licensed Lucide Static SVG instead of a custom drawing. The final screenshot crop is QA evidence only; the supplied reference was not edited.
- Copy and content: “5名様限定”, “残り3名様”, Sunday deadline, and the distinction between discount applications and subsequently arranged appointment dates are present. Numbers come from the shared week-specific configuration. Zero and unknown states have separate messages; unit tests cover them.

## Functional checks

All three placements show capacity 5 and remaining 3. No console errors. Existing LINE destinations remain intact; no reservation or message was submitted. The temporary responsive viewport override was reset. Thirteen date/availability tests pass; the complete suite has 201 passes, 100 pre-existing skips, and the same two pre-existing FAQ-navigation failures.

No P0/P1/P2 findings remain. Accepted P3 adaptation: the deadline may occupy two lines on mobile because the banner sits inside the existing clinic card. No publication was performed.


### Publication follow-up: remaining 2

User authorized publication and set remaining places to 2 on 2026-11-01. The shared configuration was updated from 3 to 2. All three rendered placements show capacity 5 and remaining 2. Screenshot: `C:/Users/takus/Downloads/hizakozou-main/output/new-article-20261031/discount-remaining-2-local.png`. The IAB confirmation API returned an unavailable error; the existing Playwright verification browser was used as the documented unavailable-browser fallback. Full suite: 201 passed, 100 skipped, same two pre-existing failures.

final result: passed

---

# FAQ・コラム・トップ写真整理 実施記録（2026-11-04）

対象はユーザー指定の1・2・3。ローカルに反映済み。コミット・プッシュ・本番公開は未実施。

## 変更内容

1. FAQを既存の新デザインへ統一。6カテゴリー・19問の質問と回答は変更せず、表示本文と一致するFAQPage構造化データを19問で再生成。
2. 全81記事とコラム一覧を生成元のテンプレートから統一。既存のロゴ・Instagram・LINEの素材を使用。デスクトップの共通メニューはTOPと優先6ページの7項目。患者様のお声・症状別・コラム・お知らせはスマホメニューとフッターに残す。
3. トップの写真を整理。説明・カウンセリング・立ち上がり・セルフケアは初回の流れに残し、施術説明は股関節確認の1枚と3つの説明へ整理。院内紹介は3つのリンク、お知らせはテキスト、アクセスは室内と入口の2枚。患者様の写真は5枚の一覧に残し、本文での重複5枚を外す。お声と原本へのリンクは保持。

追加の修正: 腰痛・坐骨神経痛ページのヘッダー外に残っていた旧メニューを除去。一覧の検索条件クリア後に件数が戻らない問題を、フォームのリセット完了後に更新する形へ修正。

## Source visual truth / 比較条件

- 既存の院長紹介ページを基準とした。実装前のHTMLは `C:/Users/takus/Downloads/hizakozou-main/output/muse-implementation-20261104/before/staff.html` に保存。
- Source capture: `screens/source-staff-desktop.png`。
- Implementation capture: `screens/faq-desktop-final.png`、`screens/column-desktop-final.png`、`screens/column-body-desktop-final.png`。
- 同じIAB・CSS viewport 1440×900、取得PNGはいずれも1425×891。deviceScaleFactorを変更せず、元のPNGのまま比較。スクリーンショットはスクロールバー等のブラウザー領域を除いた取得寸法として別記した。
- 全体比較: sourceとFAQ最終版を同じツール結果内で表示し比較。異なるページ内容のため、本文の構成や写真とFAQの有無は一致を求めず、書体・色・共通部品・余白の関係を確認。
- 細部比較: `screens/comparison-header.png`。同じ幅のヘッダーを上下に配置。11項目から7項目への変更、ナビの読みやすい14px、現在ページの下線は意図した変更。
- 追加画面幅: 390×844、768×1024。PNG寸法は `screens/dimensions.json` を参照。リサイズ直後の不完全なタブレット取得は採用せず、安定後に撮り直した。

## 比較履歴と修正

- [P2、解消] 初回実装でLINEボタンが白いカレンダー表示になっていた。既存のLINE素材・緑色・形に合わせ、Instagramも既存素材に統一。ヘッダーの2段構成と高さを既存と合わせた。`comparison-header.png` で修正後を比較。
- [P2、解消] 初回の見出しが明朝体で、院長紹介の現行見出しと異なった。既存のゴシック系書体へ合わせ、FAQの背景も既存のミント系へ統一。修正後のFAQ・記事の画面で確認。
- [P2、解消] 一覧のカテゴリー・日付・記事本文の見出しに旧青色が残った。限定したCSSで配色と優先順位を整理。最終の一覧・記事画面で確認。
- [機能、解消] 検索「靴」で4件になった後、条件クリアで77件へ戻ることを実画面で確認。

## 5つの確認面

- 書体: 既存のゴシック系見出しに統一。本文16pxを基本に維持し、見出しの折り返しとFAQの長い質問を確認。
- 余白・構成: FAQのカテゴリ間隔、1枚の写真と施術説明、写真のない院内紹介・お知らせ、アクセス2枚、写真を外したお声本文を確認。3画面幅で横にはみ出す箇所なし。
- 色: 既存の緑・ミント・白を使用。記事は読書用の明るい背景を保つ。LINEは既存の緑。キーボードフォーカスはオレンジの輪郭を確認。
- 画像: ロゴと各SNSの元素材を使用。院内写真の場面と隣の説明が対応し、スマホでも要点が見える。既存画像の削除・新規撮影はなし。
- 内容: FAQ19問・全81記事の本文を実装前と照合。SEOメタ情報・title・h1・canonical・robotsも保持。写真整理以外の本文変更は、院内紹介の案内文とリンク追加のみ。

## 動作・検証

- `npm run generate:blog:source -- --source content/source/2026-11-spinal-stenosis-posture-chest-up.md` 実行。81記事の生成差分を確認。
- `npm run build:chrome` の再実行は変更0件。
- `npm test`: 204件合格、失敗0件。既存デザイン向けの100件は従来どおりスキップ。
- `npm run check:blog-links`: 82ページ・4,013参照を確認。
- 独立したHTML検査: 公開用120ページ・10,546参照のファイルとアンカーを確認し、リンク切れ0件。共通ヘッダー116ページを確認。
- FAQの開閉、Enterキーでの開閉、モバイルメニューの開閉・Escape・FAQへの移動、記事の目次内リンク、検索・条件クリアを実画面で確認。
- FAQ・コラム・トップ・腰痛ページのコンソールエラー0件。LINEや電話へ実際の送信・発信はしていない。
- `git diff --check` 問題なし。既存の未コミット10ファイルの本文は実装前バックアップと比較して保持。
- GitNexusのbuildBlogは直接依存1件・LOW。ただし索引が古く、新規部品とインライン処理は未索引。ソース・全生成差分・上記検証で範囲を確認した。

## 保守と残る範囲

- 共通部分の編集元は `templates/site-header.html`、`site-footer.html`、`site-contact.html`。記事は既存どおりMarkdownから生成する。固定ページの共通部分は `npm run build:chrome`、記事は通常の生成コマンドで更新する。
- 構造化データが検索結果に表示される保証やサイトリンクの指定はしていない。今回の確認はローカル。すべての記事を個別に3画面幅で目視したものではなく、共通処理の全出力照合と代表ページの画面確認を組み合わせた。
- MUSEのトリミング見本ファイルは未受領のため使用していない。
- 制作の本文・医療内容は変更していないため、新たなClaude文章確認は依頼していない。

final result: passed

## 2026-12-14　整体院ひざこぞうの共通デザイン

### 比較条件

- 見本はユーザー選定の③案。ローカルの `output/playwright/ref.png`（1519×1036 px）を使用。PC幅1170、スマホ幅336として、区切りを除いた各画面を比較。
- 実装はトップ初期表示、メニューを閉じた状態。Chromium、DPR 1、CSS幅と撮影ピクセルを一致させた `output/playwright/home-1170.png` と `output/playwright/home-336.png`（高さ1036）。`output/playwright/compare.png` は両方を同倍率で幅1100に縮小し、見本の下に並べたもの。比較画像や検証ログはローカルのみ。
- モックの生成写真は使わず、既存の実写で立ち姿勢の確認を示す。深緑の面、黄色の強調、横組みの見出し、初回料金・時間・アクセス、症状別リンクの順を再現。既存の案内先・Instagramは維持し、装飾線は簡略化。

### 見つけた問題と再確認

1. 初回はスマホで写真下の曲線が隠れ、PCで主見出しと料金が小さかった。写真の重なり、文字サイズ、余白を修正。上記比較画像で指先と足元、改行、料金案内を確認。
2. 予約画面の初回情報が小さく、旧レイアウトのパンくず上に空白が残った。予約写真と案内を縦積みにし、パンくずの余白を削減。`output/playwright/reserve-390.png` と `output/playwright/back-390.png` で再確認。
3. 旧テンプレートの文字色が新背景で読みにくかった。院長紹介、施術、FAQ、アクセス、お客様の声、コラムのタグ、症状別の受診案内を修正。固定ボタンの重なりも解消。`output/playwright/revised.png`、`output/playwright/done.png` で再確認。
4. 幅820で院長画像の遅延読み込み後に料金リンクの移動先がずれた。画像幅を予約し、390、820、1440でリンク移動、メニュー、FAQ、コラム絞り込み、問い合わせ・予約の必須チェックを再実行。実送信なし。ブラウザのトップ表示でコンソールエラーなし。
5. 本番向け121ページを幅320、390、820、1170、1440で確認。全605表示でページ横幅超過なし。簡易的な文字色検査は単色部分が対象で、包括的なアクセシビリティ検査ではない。サイト内のリンク先、構造化データ、生成後の差分を点検。医学的な解説の変更なし。Claudeへの新規依頼なし。

final result: passed
