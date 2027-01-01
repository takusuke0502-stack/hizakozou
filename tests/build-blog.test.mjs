import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import {
  buildIndexContent,
  buildPostContent,
  normalizeSymptomPageDesign,
  parseMarkdownImage,
  parseMarkdownVideo,
  renderBody,
  replaceDirectoryAtomically,
  selectBlogRelatedPosts
} from "../scripts/build-blog.mjs";
import { normalizeArticleLayout, parseSourceFile } from "../scripts/generate-blog.mjs";

const site = {
  name: "整体院ひざこぞう",
  subtitle: "柏市の足腰専門整体院",
  phone: "04-7197-5870",
  blogTitle: "足腰・慢性痛の読みもの",
  blogDescription: "腰痛、坐骨神経痛、股関節痛、膝の痛みなど、足腰の不調でお悩みの方へ。来院前に知っておきたい身体の見方やセルフケアの考え方を、整体院ひざこぞうがわかりやすく整理します。",
  cta: {
    href: "https://lin.ee/X01F2mP",
    label: "LINEで相談する",
    subtext: "気になることは来院前に相談できます。"
  }
};

const categories = new Map([
  ["knee-pain", { slug: "knee-pain", name: "膝の痛み", description: "膝の痛みで相談の多いテーマです。" }],
  ["lower-back-pain", { slug: "lower-back-pain", name: "腰の痛み", description: "腰の痛みと足腰のつながりを扱います。" }],
  ["foot-walking", { slug: "foot-walking", name: "足・歩き方", description: "足裏や歩き方を扱います。" }],
  ["exercise-therapy", { slug: "exercise-therapy", name: "運動療法・セルフケア", description: "無理のない動きづくりを扱います。" }]
]);

const posts = [
  {
    slug: "shoulder-stiffness-posture-breathing",
    title: "肩こりが続く原因は姿勢だけ？",
    description: "肩こりと呼吸を整理します。",
    date: "2026-04-18",
    eyecatch: "/image/medical-interview.webp",
    tags: ["肩こり"],
    relatedSymptoms: [{ href: "/symptoms/shoulder-stiffness.html", label: "肩こり" }],
    category: categories.get("exercise-therapy")
  },
  {
    slug: "knee-pain-not-healing-honest-answer",
    title: "膝は治らないと思っていませんか？",
    description: "膝の痛みをあきらめる前に確認したいこと。",
    date: "2026-04-03",
    eyecatch: "/image/knee-symptom.webp",
    category: categories.get("knee-pain")
  },
  {
    slug: "knee-effusion-water-in-knee",
    title: "膝に水が溜まる原因と対処法",
    description: "膝の水と炎症を整理します。",
    date: "2026-04-12",
    eyecatch: "/image/knee-symptom-close.webp",
    category: categories.get("knee-pain")
  },
  {
    slug: "seven-checkpoints-for-knee-pain-improvement",
    title: "施術で必ず確認する7つのポイント",
    description: "膝だけでなく歩き方や股関節まで確認します。",
    date: "2026-04-03",
    eyecatch: "/image/medical-interview.webp",
    category: categories.get("knee-pain")
  }
];

test("upsertRelatedStyles preserves education styles and links the shared discovery stylesheet", async () => {
  const buildBlogModule = await import("../scripts/build-blog.mjs");
  assert.equal(typeof buildBlogModule.upsertRelatedStyles, "function");

  const educationStyles = `/* SAMPLE_EDUCATION_STYLES_START */
.sample-education{color:#234d24}
/* SAMPLE_EDUCATION_STYLES_END */`;
  const input = `<head><style>
/* BLOG_RELATED_ARTICLES_STYLES_START */
.old-related{color:red}
${educationStyles}
/* BLOG_RELATED_ARTICLES_STYLES_END */
</style></head>`;

  const output = buildBlogModule.upsertRelatedStyles(input);

  assert.equal((output.match(/SAMPLE_EDUCATION_STYLES_START/g) ?? []).length, 1);
  assert.match(output, /<link rel="stylesheet" href="site-discovery\.css">/);
  assert.doesNotMatch(output, /\.related-articles-slider\{/);
  assert.doesNotMatch(output, /BLOG_RELATED_ARTICLES_STYLES_START/);
  assert.match(output, /\.sample-education\{color:#234d24\}/);
});

test("blog index uses one filterable article list without duplicated category cards", () => {
  const html = buildIndexContent(site, posts, categories);

  assert.match(html, /data-blog-filter-form/);
  assert.match(html, /placeholder="例：坐骨神経痛、歩くと痛い"/);
  assert.match(html, /data-blog-category/);
  assert.match(html, /<option value="lower-back-pain">腰の痛み<\/option>/);
  assert.match(html, /<option value="foot-walking">足・歩き方<\/option>/);
  assert.match(html, /data-blog-symptom/);
  assert.match(html, /<option value="\/symptoms\/shoulder-stiffness\.html">肩こり<\/option>/);
  assert.match(html, /data-blog-search/);
  assert.match(html, /data-blog-result-count/);
  assert.match(html, /blog-card-grid/);
  assert.match(html, /article-list-item--card/);
  assert.match(html, /blog-index-sequence/);
  assert.match(html, /article-list-item__date/);
  assert.match(html, /すべての記事/);
  assert.doesNotMatch(html, /hero-block/);
  assert.doesNotMatch(html, /hero-actions/);
  assert.doesNotMatch(html, /column-filter/);
  assert.doesNotMatch(html, /category-sections/);
  assert.equal((html.match(/posts\/shoulder-stiffness-posture-breathing\//g) ?? []).length, 1);
  assert.doesNotMatch(html, /膝痛専門 お役立ち情報一覧/);
  assert.doesNotMatch(html, /まず読む3本/);
  assert.doesNotMatch(html, /category-section--recommended/);

  const searchIndex = html.indexOf("column-search-panel");
  const articleIndex = html.indexOf("すべての記事");
  assert.ok(searchIndex > -1, "search panel should exist");
  assert.ok(articleIndex > -1, "article heading should exist");
  assert.ok(searchIndex < articleIndex, "search panel should appear before the article list");
});

test("blog index uses the same taskbar links as the LP", () => {
  const html = readFileSync(new URL("../blog/index.html", import.meta.url), "utf8");

  assert.match(html, /<title>足腰・慢性痛の読みもの｜整体院ひざこぞう<\/title>/);
  assert.match(html, /<meta property="og:title" content="足腰・慢性痛の読みもの｜整体院ひざこぞう">/);
  assert.match(html, /<meta name="twitter:title" content="足腰・慢性痛の読みもの｜整体院ひざこぞう">/);
  const home = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const nav = page => page.match(/<nav class="clinic-desktop-nav"[^>]*>([\s\S]*?)<\/nav>/)[1].replace(/ aria-current="page"/g, "");
  assert.equal(nav(html), nav(home));
  const { posts: published } = JSON.parse(readFileSync(new URL("../data/blog-posts.json", import.meta.url), "utf8"));
  for (const post of published) {
    const article = readFileSync(new URL(`../blog/posts/${post.slug}/index.html`, import.meta.url), "utf8");
    assert.equal(nav(article), nav(home), `${post.slug}: desktop links stay consistent after generation`);
    assert.equal((article.match(/<header class="clinic-header">/g) ?? []).length, 1);
    assert.equal((article.match(/id="clinic-mobile-menu"/g) ?? []).length, 1);
    assert.doesNotMatch(article, /\{\{SITE_(?:HEADER|FOOTER|CONTACT)\}\}/);
  }
  assert.equal((nav(html).match(/<a /g) ?? []).length, 7);
  assert.match(nav(html), /href="\/faq\.html"/);
  assert.match(nav(html), /href="\/staff\.html"/);
  assert.match(html, /aria-controls="clinic-mobile-menu"/);
  assert.match(html, /id="clinic-mobile-menu"[^>]*hidden/);
  assert.match(html, /href="\/access\.html"[\s\S]*アクセス・道順/);
  assert.doesNotMatch(html, /膝の痛み・慢性痛の読みもの/);
  assert.doesNotMatch(html, /膝痛専門 お役立ち情報一覧/);
  assert.doesNotMatch(html, /膝痛専門 お役立ち情報/);
  assert.doesNotMatch(html, /まず読む3本/);
  assert.match(html, /column-search-panel/);
});

test("blog index meta description reflects foot-waist pain and numbness intent", () => {
  const html = readFileSync(new URL("../blog/index.html", import.meta.url), "utf8");

  assert.match(html, /<meta name="description" content="腰痛、坐骨神経痛、股関節痛、膝の痛みなど、足腰の不調でお悩みの方へ。来院前に知っておきたい身体の見方やセルフケアの考え方を、整体院ひざこぞうがわかりやすく整理します。">/);
  assert.match(html, /<p class="footer-title">柏市の足腰専門整体院 整体院ひざこぞう<\/p>/);
  assert.match(html, /<p class="footer-text">千葉県柏市｜腰痛・坐骨神経痛・股関節痛・膝痛など足腰の慢性痛相談<\/p>/);
  assert.doesNotMatch(html, /首・肩・手|肩こり、五十肩、首の痛み/);
  assert.doesNotMatch(html, /柏市で膝の痛みや慢性痛のご相談を承る整体院です。/);
});

test("sciatica root-cause column is published and linked from the blog index", () => {
  const source = readFileSync(new URL("../content/source/2026-06-sciatica-root-cause.md", import.meta.url), "utf8");
  const indexHtml = readFileSync(new URL("../blog/index.html", import.meta.url), "utf8");
  const postHtml = readFileSync(new URL("../blog/posts/sciatica-root-cause/index.html", import.meta.url), "utf8");
  const blogData = JSON.parse(readFileSync(new URL("../data/blog-posts.json", import.meta.url), "utf8"));
  const sitemap = readFileSync(new URL("../sitemap.xml", import.meta.url), "utf8");

  assert.match(source, /^slug: sciatica-root-cause$/m);
  assert.doesNotMatch(source, /\*\*/);
  assert.doesNotMatch(source, /必ず改善|完全に解放|100%戻る|一生根本改善することはない/);

  assert.match(indexHtml, /href="posts\/sciatica-root-cause\/"/);
  assert.match(postHtml, /<h1>【健康コラム】お尻から太ももの裏がビリビリ…坐骨神経痛で確認したい腰・股関節・身体の使い方<\/h1>/);
  assert.match(postHtml, /<meta name="description" content="お尻から太ももの裏がビリビリする/);
  assert.match(postHtml, /どんな場面でつらくなりますか？/);
  assert.match(postHtml, /店舗情報・アクセス|ご相談・アクセス/);
  assert.match(postHtml, /LINEで相談する/);
  assert.doesNotMatch(postHtml, /\*\*/);
  assert.doesNotMatch(postHtml, /必ず改善|完全に解放|100%戻る|一生根本改善することはない/);

  assert.ok(blogData.posts.some((post) => post.slug === "sciatica-root-cause"));
  assert.match(sitemap, /https:\/\/hizakozou\.jp\/blog\/posts\/sciatica-root-cause\//);
});

test("renderBody keeps mixed bullet groups scannable as lists", () => {
  const html = renderBody({
    body: [
      "まず痛みの出方を確認します。",
      "- 階段で痛む",
      "- 歩き始めに痛む",
      "強い腫れがある場合は無理をしません。"
    ]
  });

  assert.equal(
    html,
    "<p>まず痛みの出方を確認します。</p><ul class=\"check-list\"><li>階段で痛む</li><li>歩き始めに痛む</li></ul><p>強い腫れがある場合は無理をしません。</p>"
  );
});

test("renderBody converts safe markdown links into article links", () => {
  const html = renderBody({
    body: [
      "詳しくは[変形性膝関節症の相談ページ](/symptoms/knee-osteoarthritis.html)も参考にしてください。"
    ]
  });

  assert.equal(
    html,
    '<p>詳しくは<a href="/symptoms/knee-osteoarthritis.html">変形性膝関節症の相談ページ</a>も参考にしてください。</p>'
  );
});

test("buildPostContent converts markdown links in article lead", () => {
  const html = buildPostContent(site, {
    title: "階段で膝が痛い原因は？",
    description: "階段の膝痛を整理します。",
    lead: "詳しくは[柏駅周辺で膝痛に悩む方への記事](/blog/posts/kashiwa-station-knee-pain-guide/)も参考にしてください。",
    slug: "knee-pain-stairs-guide",
    eyecatch: "/image/knee-symptom.webp",
    date: "2026-03-31",
    updatedDate: "2026-04-20",
    category: categories.get("knee-pain"),
    tags: ["膝痛"],
    sections: [],
    faq: [],
    relatedSymptoms: [],
    cta: {
      href: "https://lin.ee/X01F2mP",
      label: "LINEで相談する",
      note: "来院前に相談できます。"
    }
  }, []);

  assert.match(html, /class="article-readable-lead"/);
  assert.match(html, /<a href="\/blog\/posts\/kashiwa-station-knee-pain-guide\/">/);
  assert.doesNotMatch(html, /\[柏駅周辺で膝痛に悩む方への記事\]\(/);
});

test("buildPostContent adds the author review block to normal articles near the article footer", () => {
  const html = buildPostContent(site, {
    title: "通常記事の執筆者表示テスト",
    description: "通常記事にも執筆者情報を表示します。",
    lead: "通常記事のリード文です。",
    slug: "normal-author-footer-check",
    reviewedDate: "2026-04-20",
    eyecatch: "/image/knee-symptom.webp",
    date: "2026-04-01",
    updatedDate: "2026-04-20",
    category: categories.get("knee-pain"),
    tags: ["膝痛"],
    sections: [
      { heading: "本文見出し", body: ["本文のあとに執筆者情報を置きます。"] }
    ],
    faq: [],
    relatedSymptoms: [],
    cta: {
      href: "https://lin.ee/X01F2mP",
      label: "LINEで相談する",
      note: "来院前に相談できます。"
    }
  }, []);

  assert.match(html, /article-trust-panel/);
  assert.match(html, /執筆者・確認日/);
  assert.match(html, /川上卓哉/);
  assert.match(html, /柔道整復師（国家資格）／施術歴15年／累計施術約2万件/);
  assert.match(html, /内容確認日：2026年4月20日/);
  assert.match(html, /href="\/staff\.html">代表の経歴・資格を見る<\/a>/);
  assert.ok(html.indexOf("本文見出し") < html.indexOf("article-trust-panel"), "author block should appear after article body");
  assert.doesNotMatch(html, /article-trust-panel__references/);
});

test("buildPostContent uses the current first-visit facts without regular pricing", () => {
  const html = buildPostContent(site, {
    title: "初回案内の表示テスト",
    description: "初回案内の事実情報を確認します。",
    lead: "初回案内のリード文です。",
    slug: "first-visit-facts-check",
    eyecatch: "/image/knee-symptom.webp",
    date: "2026-07-18",
    updatedDate: "2026-07-18",
    category: categories.get("knee-pain"),
    tags: ["膝痛"],
    sections: [],
    faq: [],
    relatedSymptoms: [],
    cta: {
      href: "https://lin.ee/X01F2mP",
      label: "LINEで相談する",
      note: "来院前に相談できます。"
    }
  }, []);

  assert.match(html, /初回のご案内/);
  assert.match(html, /約90分（カウンセリング・状態確認・施術・今後のご説明）/);
  assert.match(html, /初回料金/);
  assert.match(html, /1,980<small>円（税込）<\/small>/);
  assert.doesNotMatch(html, /通常料金|10,000円|2回目以降|回数券/);
});

test("renderBody converts a Markdown image into a responsive figure", () => {
  const html = renderBody({
    body: [
      "画像の前の文章です。",
      '![椅子から立ち上がるときの足の位置](/image/blog/sample/sample-movement-check-1200.webp "立ち上がりでは足の位置も確認します")',
      "画像の後の文章です。"
    ]
  });

  assert.deepEqual(parseMarkdownImage('![説明](/image/blog/sample/sample-hero-1200.webp "短い説明")'), {
    alt: "説明",
    src: "/image/blog/sample/sample-hero-1200.webp",
    caption: "短い説明"
  });
  assert.match(html, /<figure class="article-body-figure">/);
  assert.match(html, /<picture>/);
  assert.match(html, /sample-movement-check-480\.webp 480w, \/image\/blog\/sample\/sample-movement-check-768\.webp 768w, \/image\/blog\/sample\/sample-movement-check-1200\.webp 1200w/);
  assert.match(html, /alt="椅子から立ち上がるときの足の位置"/);
  assert.match(html, /loading="lazy"/);
  assert.match(html, /<figcaption>立ち上がりでは足の位置も確認します<\/figcaption>/);
  assert.ok(html.indexOf("画像の前の文章です") < html.indexOf("article-body-figure"));
  assert.ok(html.indexOf("article-body-figure") < html.indexOf("画像の後の文章です"));
});

test("readable-v3 adds a mobile disclosure TOC and text-only related articles", () => {
  const html = buildPostContent(site, {
    title: "読みやすい新レイアウト",
    description: "スマートフォンとPCで読みやすい記事です。",
    lead: "導入文です。",
    slug: "readable-v3-check",
    eyecatch: "/image/blog/readable-v3-check/readable-v3-check-hero-1200.webp",
    heroAlt: "椅子に座って身体の状態を確認する様子",
    date: "2026-07-18",
    updatedDate: "2026-07-18",
    layout: "readable-v3",
    category: categories.get("knee-pain"),
    tags: ["膝痛"],
    sections: [{ heading: "本文", body: ["本文です。"] }],
    faq: [],
    relatedSymptoms: [],
    parentSymptom: "/symptoms/knee-osteoarthritis.html",
    cta: { href: "https://lin.ee/X01F2mP", label: "LINEで相談する", note: "相談できます。" }
  }, [posts[1], posts[2]]);

  assert.match(html, /article-layout--readable-v3/);
  assert.match(html, /article-content--readable-v3/);
  assert.match(html, /<details class="article-toc article-toc--disclosure">/);
  assert.match(html, /<nav aria-label="この記事の目次" data-article-toc>/);
  assert.match(html, /data-toc-link/);
  assert.match(html, /readable-v3-check-hero-480\.webp 480w/);
  assert.match(html, /alt="椅子に座って身体の状態を確認する様子"/);
  assert.match(html, /href="\/symptoms\/knee-osteoarthritis\.html">関連する症状案内を見る/);
  assert.match(html, /readable-related-text-list/);
  assert.match(html, /膝は治らないと思っていませんか？/);
  assert.doesNotMatch(html, /readable-related-card__thumb/);
});

test("Phase 4 pilot migrates the five readable articles with internal and related links", () => {
  const pilotSources = [
    ["2026-03-lower-back-pain-and-knee-link.md", "lower-back-pain-and-knee-link"],
    ["2026-03-knee-walking.md", "knee-walking"],
    ["2026-03-exercise-therapy-first-step.md", "exercise-therapy-first-step"],
    ["2026-04-chronic-pain-why-it-lasts.md", "chronic-pain-why-it-lasts"],
    ["2026-04-plantar-fasciitis-arch-walking.md", "plantar-fasciitis-arch-walking"]
  ];

  for (const [sourceName, slug] of pilotSources) {
    const source = readFileSync(new URL(`../content/source/${sourceName}`, import.meta.url), "utf8");
    const body = source.replace(/^---[\s\S]*?---\s*/, "");
    const relatedSlugs = source.match(/^relatedSlugs:\s*(.+)$/m)?.[1]
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean) ?? [];
    const internalLinks = body.match(/\[[^\]]+\]\(\/(?:blog\/posts|symptoms)\//g) ?? [];
    const generated = readFileSync(new URL(`../blog/posts/${slug}/index.html`, import.meta.url), "utf8");
    const generatedBody = generated.match(/<div class="article-content[\s\S]*?<aside class="article-side">/)?.[0] ?? "";
    const publishedInternalLinks = generatedBody.match(/href="\/(?:blog\/posts|symptoms)\//g) ?? [];

    assert.match(source, /^layout: readable-v3$/m, `${slug} should use readable-v3`);
    assert.ok(body.length >= 1500, `${slug} should keep a useful article length`);
    assert.ok(relatedSlugs.length >= 2, `${slug} should explicitly select at least two related articles`);
    assert.ok(internalLinks.length >= 2, `${slug} should include contextual internal links`);
    assert.ok(publishedInternalLinks.length >= 2, `${slug} should publish its contextual internal links`);
    assert.match(generated, /article-content--readable-v3/, `${slug} should render the Phase 4 layout`);
    assert.match(generated, /article-toc--disclosure/, `${slug} should render the mobile disclosure TOC`);
    assert.match(generated, /readable-related-text-list/, `${slug} should use compact related links`);
    assert.match(generated, /article-trust-panel/, `${slug} should retain author and reference information`);
  }
});

test("Phase 4 expands the eight short articles with reviewed sources and contextual links", () => {
  const shortArticleSources = [
    ["2026-04-elbow-pain-grip-shoulder.md", "elbow-pain-grip-shoulder", "elbow-pain", "日本整形外科学会 テニス肘"],
    ["2026-04-tmj-neck-posture-relation.md", "tmj-neck-posture-relation", "tmj", "日本顎関節学会 顎関節症とは"],
    ["2026-04-frozen-shoulder-safe-movement.md", "frozen-shoulder-safe-movement", "frozen-shoulder", "日本整形外科学会 五十肩"],
    ["2026-04-shoulder-stiffness-posture-breathing.md", "shoulder-stiffness-posture-breathing", "shoulder-stiffness", "日本整形外科学会 肩こり"],
    ["2026-05-kashiwa-station-knee-pain-guide.md", "kashiwa-station-knee-pain-guide", "knee-pain", "日本整形外科学会 変形性膝関節症"],
    ["2026-05-knee-medial-pain-difference.md", "knee-medial-pain-difference", "guide-medial-knee", "日本整形外科学会｜変形性膝関節症"],
    ["2026-05-knee-effusion-walking-guide.md", "knee-effusion-walking-guide", "knee-pain", "日本整形外科学会 変形性膝関節症"],
    ["2026-05-knee-osteoarthritis-before-surgery-walking.md", "knee-osteoarthritis-before-surgery-walking", "knee-pain", "日本整形外科学会 変形性膝関節症"]
  ];

  for (const [sourceName, slug, referencePreset, referenceLabel] of shortArticleSources) {
    const source = readFileSync(new URL(`../content/source/${sourceName}`, import.meta.url), "utf8");
    const body = source.replace(/^---[\s\S]*?---\s*/, "");
    const plainBody = body
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/\[([^\]]+)\]\([^\)]+\)/g, "$1")
      .replace(/[\s`*_>#-]/g, "");
    const relatedSlugs = source.match(/^relatedSlugs:\s*(.+)$/m)?.[1]
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean) ?? [];
    const internalLinks = body.match(/\[[^\]]+\]\(\/(?:blog\/posts|symptoms)\//g) ?? [];
    const generated = readFileSync(new URL(`../blog/posts/${slug}/index.html`, import.meta.url), "utf8");
    const generatedBody = generated.match(/<div class="article-content[\s\S]*?<aside class="article-side">/)?.[0] ?? "";
    const publishedInternalLinks = generatedBody.match(/href="\/(?:blog\/posts|symptoms)\//g) ?? [];

    assert.match(source, /^layout: readable-v3$/m, `${slug} should use readable-v3`);
    assert.match(source, slug === "knee-medial-pain-difference" ? /^updatedDate: 2026-12-13$/m : /^updatedDate: 2026-07-18$/m, `${slug} should expose the revision date`);
    assert.match(source, /^reviewedDate: 2026-07-18$/m, `${slug} should expose the review date`);
    assert.match(source, new RegExp(`^referencePreset: ${referencePreset}$`, "m"));
    assert.ok(plainBody.length >= 1500 && plainBody.length <= 3000, `${slug} should meet the article length target`);
    assert.ok(relatedSlugs.length >= 3, `${slug} should explicitly select three related articles`);
    assert.ok(internalLinks.length >= 2, `${slug} should include contextual internal links`);
    assert.ok(publishedInternalLinks.length >= 2, `${slug} should publish its contextual internal links`);
    assert.match(generated, /article-content--readable-v3/, `${slug} should render the Phase 4 layout`);
    assert.match(generated, /article-toc--disclosure/, `${slug} should render the mobile disclosure TOC`);
    assert.match(generated, /readable-related-text-list/, `${slug} should use compact related links`);
    assert.match(generated, /article-trust-panel__references/, `${slug} should publish reviewed references`);
    assert.ok(generated.includes(referenceLabel), `${slug} should publish its matching public reference`);
  }
});

test("lateral femoral cutaneous nerve article publishes reviewed copy and responsive images", () => {
  const slug = "lateral-thigh-pain-lateral-femoral-cutaneous-nerve";
  const source = readFileSync(new URL(`../content/source/2026-07-${slug}.md`, import.meta.url), "utf8");
  const body = source.replace(/^---[\s\S]*?---\s*/, "");
  const plainBody = body
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/!\[([^\]]*)\]\([^\)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^\)]+\)/g, "$1")
    .replace(/[\s`*_>#-]/g, "");
  const bodyImages = body.match(/^!\[[^\]]+\]\([^\)]+\)$/gm) ?? [];
  const internalLinks = body.match(/\[[^\]]+\]\(\/(?:blog\/posts|symptoms)\//g) ?? [];
  const generated = readFileSync(new URL(`../blog/posts/${slug}/index.html`, import.meta.url), "utf8");

  assert.match(source, /^layout: readable-v3$/m);
  assert.match(source, /^referencePreset: lateral-femoral-cutaneous-nerve$/m);
  assert.ok(plainBody.length >= 1500 && plainBody.length <= 3000, "article should stay within the requested length");
  assert.equal(bodyImages.length, 3, "article should place three supporting images in the body");
  assert.ok(internalLinks.length >= 3, "article should include contextual internal links");
  assert.doesNotMatch(body, /治療|治る|根本解決|必ず良くなる|絶対に改善/);
  assert.match(generated, /article-content--readable-v3/);
  assert.match(generated, /lateral-thigh-pain-lateral-femoral-cutaneous-nerve-hero-480\.webp 480w/);
  assert.equal((generated.match(/class="article-body-figure"/g) ?? []).length, 3);
  assert.match(generated, /lateral-thigh-pain-lateral-femoral-cutaneous-nerve-self-care-768\.webp 768w/);
  assert.match(generated, /米国国立神経疾患・脳卒中研究所/);
  assert.match(generated, /米国整形外科学会（AAOS）/);
  assert.match(generated, /Johns Hopkins Medicine/);
  assert.match(generated, /href="\/staff\.html"/);

  for (const name of ["hero", "symptom-area", "compression-causes", "self-care"]) {
    for (const width of [480, 768, 1200]) {
      assert.doesNotThrow(() => readFileSync(new URL(`../image/blog/${slug}/${slug}-${name}-${width}.webp`, import.meta.url)));
    }
  }
});

test("femoral neuralgia article separates weakness red flags and publishes approved images", () => {
  const slug = "femoral-neuralgia";
  const source = readFileSync(new URL("../content/source/2026-07-femoral-neuralgia.md", import.meta.url), "utf8");
  const body = source.replace(/^---[\s\S]*?---\s*/, "");
  const plainBody = body
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/!\[([^\]]*)\]\([^\)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^\)]+\)/g, "$1")
    .replace(/[\s`*_>#-]/g, "");
  const bodyImages = body.match(/^!\[[^\]]+\]\([^\)]+\)$/gm) ?? [];
  const internalLinks = body.match(/\[[^\]]+\]\(\/(?:blog\/posts|symptoms)\//g) ?? [];
  const generated = readFileSync(new URL(`../blog/posts/${slug}/index.html`, import.meta.url), "utf8");
  const imageManifest = readFileSync(new URL("../image/blog/image-manifest.json", import.meta.url), "utf8");

  assert.match(source, /^layout: readable-v3$/m);
  assert.match(source, /^referencePreset: femoral-neuralgia$/m);
  assert.ok(plainBody.length >= 1500 && plainBody.length <= 3000, "article should stay within the requested length");
  assert.equal(bodyImages.length, 1, "article should place the approved symptom image without a self-care exercise");
  assert.ok(internalLinks.length >= 3, "article should include contextual internal links");
  assert.doesNotMatch(body, /治療|治る|根本解決|必ず良くなる|絶対に改善/);
  assert.doesNotMatch(source, /femoral-neuralgia-causes\.png|femoral-neuralgia-causes-1200\.webp|femoral-neuralgia-self-care/);
  assert.match(generated, /article-content--readable-v3/);
  assert.match(generated, /femoral-neuralgia-hero-480\.webp 480w/);
  assert.equal((generated.match(/class="article-body-figure"/g) ?? []).length, 1);
  assert.match(generated, /家では、普段と違うことをメモしておく/);
  assert.doesNotMatch(generated, /femoral-neuralgia-self-care/);
  assert.doesNotMatch(imageManifest, /femoral-neuralgia-self-care/);
  assert.match(generated, /MedlinePlus 大腿神経機能不全/);
  assert.match(generated, /Cleveland Clinic Femoral Nerve/);
  assert.match(generated, /MedlinePlus 筋電図・神経伝導検査/);
  assert.match(generated, /href="\/staff\.html"/);

  for (const name of ["hero", "symptom-area"]) {
    for (const width of [480, 768, 1200]) {
      assert.doesNotThrow(() => readFileSync(new URL(`../image/blog/${slug}/${slug}-${name}-${width}.webp`, import.meta.url)));
    }
  }
});

test("selectBlogRelatedPosts prioritizes frontmatter slugs and rejects missing slugs", () => {
  const category = categories.get("knee-pain");
  const current = { slug: "current", category, relatedSlugs: ["third", "first"] };
  const candidates = [
    current,
    { slug: "first", category },
    { slug: "second", category },
    { slug: "third", category }
  ];

  assert.deepEqual(selectBlogRelatedPosts(current, candidates, 3).map((post) => post.slug), ["third", "first", "second"]);
  assert.throws(
    () => selectBlogRelatedPosts({ ...current, relatedSlugs: ["missing"] }, candidates),
    /Unknown relatedSlugs for current: missing/
  );
});

test("source frontmatter accepts Phase 1 metadata", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "hizakozou-source-"));
  const sourcePath = path.join(tempDir, "phase-1.md");
  await fs.writeFile(sourcePath, `---
title: Phase 1原稿
slug: phase-1-source
date: 2026-07-01
updated: 2026-07-18
description: Phase 1のfrontmatterを確認する原稿です。
category: 膝痛
region: 柏市
tags: 膝痛,歩き方
symptoms: 変形性膝関節症
symptomDescription.変形性膝関節症: 記事専用の症状説明。
heroImage: /image/blog/phase-1-source/phase-1-source-hero-1200.webp
heroAlt: 歩き方を確認する様子
author: 川上卓哉
reviewer: 川上卓哉
reviewedDate: 2026-07-18
parentSymptom: /symptoms/knee-osteoarthritis.html
relatedSlugs: first-article,second-article
searchIntent: 階段で膝が痛い理由を知りたい
layout: readable-v3
draft: true
---

導入文です。

## 本文

本文です。
`, "utf8");

  const parsed = await parseSourceFile(sourcePath, {
    categoryLookup: new Map([["膝痛", "knee-pain"]]),
    symptomLookup: new Map([["変形性膝関節症", {
      label: "変形性膝関節症",
      href: "/symptoms/knee-osteoarthritis.html",
      description: "膝の症状ページです。"
    }]])
  });

  assert.equal(parsed.relatedSymptoms[0].description, "記事専用の症状説明。");
  assert.equal(parsed.updatedDate, "2026-07-18");
  assert.equal(parsed.heroAlt, "歩き方を確認する様子");
  assert.equal(parsed.layout, "readable-v3");
  assert.equal(parsed.parentSymptom, "/symptoms/knee-osteoarthritis.html");
  assert.deepEqual(parsed.relatedSlugs, ["first-article", "second-article"]);
  assert.equal(parsed.searchIntent, "階段で膝が痛い理由を知りたい");
  assert.equal(normalizeArticleLayout("unknown-layout"), "");
});

test("buildPostContent places readable article author review below the article body with references", () => {
  const html = buildPostContent(site, {
    title: "読みやすい記事の執筆者表示テスト",
    description: "読みやすい記事でも執筆者情報は下部に表示します。",
    lead: "読みやすい記事の導入文です。",
    slug: "readable-author-footer-check",
    eyecatch: "/image/knee-symptom-wide.webp",
    date: "2026-04-01",
    updatedDate: "2026-04-20",
    reviewedDate: "2026-06-24",
    layout: "readable-v2",
    referencePreset: "chronic-pain",
    category: categories.get("knee-pain"),
    tags: ["膝痛"],
    sections: [
      { heading: "慢性痛について", body: ["本文を読んだあとに執筆者情報を確認できます。"] }
    ],
    faq: [],
    relatedSymptoms: [],
    cta: {
      href: "https://lin.ee/X01F2mP",
      label: "LINEで相談する",
      note: "来院前に相談できます。"
    }
  }, []);

  assert.doesNotMatch(html, /article-readable-overview|この記事の内容/);
  assert.ok(html.indexOf("慢性痛について") < html.indexOf("article-trust-panel"), "author block should appear after readable article body");
  assert.match(html, /article-trust-panel__references/);
  assert.match(html, /厚生労働省 慢性疼痛治療ガイドライン/);
});

test("blog article body links have visible link styling", () => {
  const css = readFileSync(new URL("../blog/assets/blog.css", import.meta.url), "utf8");

  assert.match(css, /\.article-section p a,/);
  assert.match(css, /\.article-section li a/);
  assert.match(css, /color: #2563eb;/);
  assert.match(css, /text-decoration: underline;/);
  assert.match(css, /text-underline-offset: 0\.2em;/);
});

test("normalizeSymptomPageDesign replaces inline symptom navigation and footer chrome", () => {
  const html = `
    <main>
      <section style="padding:3rem 1rem;background:#f8fafc;border-top:1px solid #e2e8f0;">
        <div class="container max-w-4xl">
          <p style="text-align:center;font-size:13px;">RELATED SYMPTOMS</p>
          <a href="knee-osteoarthritis.html" style="display:flex;" onmouseover="this.style.color='#2563eb'">変形性膝関節症</a>
        </div>
      </section>
      <!-- BLOG_RELATED_ARTICLES_START -->
      <section class="related-articles"></section>
      <!-- BLOG_RELATED_ARTICLES_END -->
      <section class="cta"></section>
    </main>
    <footer style="background:#0f172a;color:#cbd5e1;">
      <a href="../symptoms/knee-osteoarthritis.html" style="font-size:13px;" onmouseover="this.style.color='#60a5fa'">変形性膝関節症</a>
    </footer>
  `;

  const output = normalizeSymptomPageDesign(html, {
    name: "整体院ひざこぞう",
    subtitle: "柏市の整体院"
  }, {
    fileName: "shoulder-stiffness.html"
  });

  assert.match(output, /class="related-symptoms"/);
  assert.match(output, /<span class="related-symptom-card__arrow" aria-hidden="true">›<\/span>/);
  assert.match(output, /class="hk-footer-section"/);
  assert.match(output, /柏市の足腰専門整体院 整体院ひざこぞう/);
  assert.match(output, /千葉県柏市｜腰痛・坐骨神経痛・股関節痛・膝痛など足腰の慢性痛相談/);
  assert.doesNotMatch(output, /class="symptom-footer"/);
  assert.doesNotMatch(output, /膝痛専門整体院 ひざこぞう/);
  assert.doesNotMatch(output, /onmouseover/);
  assert.doesNotMatch(output, /style="display:flex;"/);
});

test("symptom related navigation is specific to the current body area", () => {
  const html = `
    <main>
      <!-- RELATED_SYMPTOMS_NAV_START -->
      <section class="related-symptoms"></section>
      <!-- RELATED_SYMPTOMS_NAV_END -->
      <!-- BLOG_RELATED_ARTICLES_START -->
      <section class="related-articles"></section>
      <!-- BLOG_RELATED_ARTICLES_END -->
    </main>
    <footer></footer>
  `;

  const shoulderOutput = normalizeSymptomPageDesign(html, site, {
    fileName: "shoulder-stiffness.html"
  });
  assert.match(shoulderOutput, /href="frozen-shoulder\.html"/);
  assert.match(shoulderOutput, /href="cervical-spondylosis\.html"/);
  assert.match(shoulderOutput, /href="thoracic-outlet\.html"/);
  assert.doesNotMatch(shoulderOutput, /href="shoulder-stiffness\.html"/);
  assert.doesNotMatch(shoulderOutput, /href="knee-osteoarthritis\.html"/);
  assert.match(shoulderOutput, /href="\/symptoms\/"[^>]*>[\s\S]*すべての症状を見る/);

  const lowerBackOutput = normalizeSymptomPageDesign(html, site, {
    fileName: "lower-back-pain.html"
  });
  assert.match(lowerBackOutput, /href="sciatica\.html"/);
  assert.match(lowerBackOutput, /href="spinal-stenosis\.html"/);
  assert.match(lowerBackOutput, /href="lumbar-disc-herniation\.html"/);
  assert.doesNotMatch(lowerBackOutput, /href="lower-back-pain\.html"/);
  assert.doesNotMatch(lowerBackOutput, /href="shoulder-stiffness\.html"/);
});

test("symptom related navigation stays compact on every configured page", () => {
  const html = `
    <main>
      <!-- RELATED_SYMPTOMS_NAV_START -->
      <section class="related-symptoms"></section>
      <!-- RELATED_SYMPTOMS_NAV_END -->
    </main>
    <footer></footer>
  `;
  const files = [
    "lower-back-pain.html",
    "sciatica.html",
    "spinal-stenosis.html",
    "lumbar-disc-herniation.html",
    "hip-osteoarthritis.html",
    "knee-osteoarthritis.html",
    "knee-effusion.html",
    "pes-anserine-bursitis.html",
    "knee-lateral-pain.html",
    "knee-posterior-pain.html",
    "knee-front-pain.html",
    "meniscus-knee-pain.html",
    "bowlegs-knee-pain.html",
    "knee-hyperextension.html",
    "ankle-stiffness-knee-pain.html",
    "plantar-fasciitis.html",
    "shoulder-stiffness.html",
    "frozen-shoulder.html",
    "cervical-spondylosis.html",
    "thoracic-outlet.html",
    "carpal-tunnel.html",
    "elbow-tendinopathy.html",
    "scoliosis.html",
    "tmj.html"
  ];

  for (const fileName of files) {
    const output = normalizeSymptomPageDesign(html, site, { fileName });
    const relatedSection = output.match(/<section class="related-symptoms">[\s\S]*?<\/section>/)?.[0] ?? "";
    const cardCount = (relatedSection.match(/class="related-symptom-card"/g) ?? []).length;

    assert.ok(cardCount >= 3 && cardCount <= 4, `${fileName} should show 3-4 related pages`);
    assert.doesNotMatch(relatedSection, new RegExp(`href="${fileName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
    assert.match(relatedSection, /class="related-symptoms__all-link" href="\/symptoms\/"/);
  }
});

test("buildPostContent starts with article content and keeps consultation guidance in the body", () => {
  const post = {
    title: "膝の痛みで来院前に知りたいこと",
    description: "膝の痛みを来院前に整理します。",
    lead: "膝の痛みで不安な方へ。",
    slug: "knee-guide",
    eyecatch: "/image/knee-symptom.webp",
    tags: ["膝痛"],
    category: categories.get("knee-pain"),
    sections: [
      { heading: "膝の痛みで考えられる原因", body: ["膝だけでなく歩き方も確認します。"] },
      { heading: "自宅で気をつけたいこと", body: ["無理をしないことが大切です。"] },
      { heading: "整体院ひざこぞうで確認すること", body: ["体全体を見ます。"] }
    ],
    faq: [
      {
        question: "階段を使っても大丈夫ですか？",
        answer: "痛みが強くならない範囲で様子を見ながら判断します。"
      }
    ],
    relatedSymptoms: [
      { label: "変形性膝関節症", href: "/symptoms/knee-osteoarthritis.html", description: "階段で膝が痛い方へ。" }
    ],
    cta: {
      href: "https://lin.ee/X01F2mP",
      label: "LINEで相談する",
      note: "来院前に相談できます。"
    }
  };

  const html = buildPostContent({ ...site, name: "整体院ひざこぞう", subtitle: "柏市の整体院", phone: "04-7114-3274" }, post, []);

  assert.doesNotMatch(html, /article-readable-overview|先に確認したいこと/);
  assert.doesNotMatch(html, /article-takeaways/);
  assert.doesNotMatch(html, /article-toc--inline/);
  assert.match(html, /article-toc--side/);
  assert.match(html, /href="#section-1"/);
  assert.match(html, /id="section-1"/);
  assert.doesNotMatch(html, /この記事の内容/);
  assert.match(html, /article-mid-cta/);
  assert.match(html, /気になることは、LINEからご相談ください/);
  assert.match(html, /symptom-card--article/);
  assert.match(html, /article-meta__date/);
  assert.match(html, /faq-item__question/);
  assert.match(html, /faq-item__answer/);
  assert.match(html, /faq-section__intro/);
  assert.doesNotMatch(html, /clinic-director-new\.webp/);
  assert.doesNotMatch(html, /<details class="faq-item">/);
  assert.doesNotMatch(html, /<summary>/);
});

test("buildPostContent renders clinic access as a scannable info block", () => {
  const post = {
    title: "坐骨神経痛の見方",
    description: "坐骨神経痛で確認したいことを整理します。",
    date: "2026-06-24",
    lead: "来院前に確認したい内容です。",
    slug: "sciatica-root-cause",
    eyecatch: "/image/medical-interview.webp",
    tags: ["坐骨神経痛"],
    category: categories.get("lower-back-pain"),
    sections: [
      {
        heading: "6. 店舗情報・アクセス",
        body: [
          "店舗名：",
          "整体院ひざこぞう",
          "住所：",
          "千葉県柏市あけぼの4-4-3 BoaSorte柏305",
          "アクセス：",
          "JR常磐線・東武アーバンパークライン「柏駅」西口より徒歩8分"
        ]
      }
    ],
    faq: [],
    relatedSymptoms: [],
    cta: {
      href: "https://lin.ee/X01F2mP",
      label: "LINEで相談する",
      note: "来院前に相談できます。"
    }
  };

  const html = buildPostContent({ ...site, phone: "04-7114-3274" }, post, []);

  assert.match(html, /article-clinic-access/);
  assert.match(html, /article-clinic-access__grid/);
  assert.match(html, /<dt>店舗名<\/dt>\s*<dd>整体院ひざこぞう<\/dd>/);
  assert.match(html, /<dt>住所<\/dt>\s*<dd>千葉県柏市あけぼの4-4-3 BoaSorte柏305<\/dd>/);
  assert.match(html, /href="\/access\.html"/);
  assert.match(html, /href="tel:0471143274"/);
  assert.match(html, /href="https:\/\/lin\.ee\/X01F2mP"/);
  assert.doesNotMatch(html, /<p>店舗名：<\/p>\s*<p>整体院ひざこぞう<\/p>/);
});

test("generated blog articles emit breadcrumb structured data", () => {
  const html = readFileSync(new URL("../blog/posts/walking-start-knee-pain-cause/index.html", import.meta.url), "utf8");
  const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
  const breadcrumb = schemas.find((schema) => schema["@type"] === "BreadcrumbList");

  assert.ok(breadcrumb, "blog articles should emit BreadcrumbList schema");
  assert.deepEqual(
    breadcrumb.itemListElement.map((item) => item.name),
    ["整体院ひざこぞう", "ブログ", "柏市で歩き始めに膝が痛い方へ｜立ち上がりでつらい膝痛の見方"]
  );
  assert.equal(breadcrumb.itemListElement[2].item, "https://hizakozou.jp/blog/posts/walking-start-knee-pain-cause/");
});

test("buildPostContent applies shared box-type rules to sections and subsections", () => {
  const post = {
    title: "記事の分類ルール確認",
    description: "box type 判定の回帰確認です。",
    date: "2026-04-21",
    lead: "見出しごとの装飾判定を確認します。",
    slug: "box-type-check",
    eyecatch: "/image/knee-symptom.webp",
    tags: ["膝痛"],
    category: categories.get("knee-pain"),
    sections: [
      { heading: "戻らない体をつくる3ステップ", body: ["手順を整理します。"] },
      { heading: "医療機関への受診を検討していただきたい目安", body: ["先に確認したい項目です。"] },
      {
        heading: "整体院ひざこぞうでの確認のポイント",
        body: ["全身のつながりを見ます。"],
        subsections: [
          { heading: "注意して見ておきたいこと", body: ["無理をしないことが大切です。"] }
        ]
      },
      { heading: "まとめ", body: ["最後に要点を整理します。"] }
    ],
    faq: [],
    relatedSymptoms: [],
    cta: {
      href: "https://lin.ee/X01F2mP",
      label: "LINEで相談する",
      note: "来院前に相談できます。"
    }
  };

  const html = buildPostContent({ ...site, name: "整体院ひざこぞう", subtitle: "柏市の整体院", phone: "04-7114-3274" }, post, []);

  assert.match(html, /article-section point-box/);
  assert.match(html, /article-section caution-box/);
  assert.match(html, /article-subsection caution-box/);
  assert.match(html, /article-section note-box/);
});

test("blog CSS suppresses native TOC markers for custom numbers", () => {
  const css = readFileSync(new URL("../blog/assets/blog.css", import.meta.url), "utf8");

  assert.match(css, /\.article-toc li\s*{[^}]*display:\s*block;[^}]*list-style:\s*none;/s);
});

test("blog CSS places the desktop side rail on the left and resets on mobile", () => {
  const css = readFileSync(new URL("../blog/assets/blog.css", import.meta.url), "utf8");

  assert.match(css, /\.article-layout\s*{[^}]*grid-template-columns:\s*300px minmax\(0,\s*760px\);/s);
  assert.match(css, /\.article-content\s*{[^}]*grid-column:\s*2;[^}]*min-width:\s*0;/s);
  assert.match(css, /\.article-side\s*{[^}]*grid-column:\s*1;[^}]*grid-row:\s*1;/s);
  assert.match(css, /@media \(max-width:\s*1024px\)\s*{[\s\S]*?\.article-content,\s*\.article-side\s*{[^}]*grid-column:\s*auto;[^}]*grid-row:\s*auto;/s);
});

test("blog CSS keeps the readable article side rail scrollable within the viewport", () => {
  const css = readFileSync(new URL("../blog/assets/blog.css", import.meta.url), "utf8");

  assert.match(css, /\.article-layout--readable \.article-side\s*{[^}]*position:\s*sticky;[^}]*top:\s*88px;[^}]*max-height:\s*calc\(100vh - 104px\);[^}]*overflow-y:\s*auto;[^}]*overscroll-behavior:\s*contain;/s);
  assert.match(css, /@media \(max-width:\s*1024px\)\s*{[\s\S]*?\.article-layout--readable \.article-side\s*{[^}]*position:\s*static;[^}]*max-height:\s*none;[^}]*overflow:\s*visible;/s);
});

test("Phase 2 CSS provides separate readable-v3 desktop and mobile reading layouts", () => {
  const css = readFileSync(new URL("../blog/assets/blog.css", import.meta.url), "utf8");

  assert.match(css, /BLOG_PHASE2_START/);
  assert.match(css, /\.article-layout--readable-v3\s*\{[^}]*grid-template-columns:\s*240px minmax\(0,\s*720px\);[^}]*gap:\s*48px;[^}]*max-width:\s*1080px;/s);
  assert.match(css, /\.article-card--readable-v3 \.article-card__body\s*\{[^}]*position:\s*static;/s);
  assert.match(css, /\.article-toc--disclosure\s*\{[^}]*display:\s*none;/s);
  assert.match(css, /@media \(max-width:\s*1023px\)\s*\{[\s\S]*?\.article-layout--readable-v3 \.article-side\s*\{[^}]*display:\s*none;/s);
  assert.match(css, /@media \(max-width:\s*767px\)\s*\{[\s\S]*?\.article-content--readable-v3 p,[\s\S]*?font-size:\s*1\.0625rem;[^}]*line-height:\s*1\.9;/s);
  assert.match(css, /\.article-content--readable-v3 \.article-readable-lead p\s*\{[^}]*font-size:\s*1\.0625rem;/s);
  assert.match(css, /\.article-content--readable-v3 \.caution-box[\s\S]*?border-left:\s*4px solid #c88b5a;/s);
  assert.match(css, /\.readable-related-text-list\s*\{/);
  assert.match(css, /\.category-section--all \.article-list-item--card,[\s\S]*?box-shadow:\s*none;/s);
});

test("Phase 2 templates include article TOC tracking and index filters", () => {
  const postTemplate = readFileSync(new URL("../templates/blog-post-template.html", import.meta.url), "utf8");
  const indexTemplate = readFileSync(new URL("../templates/blog-index-template.html", import.meta.url), "utf8");

  assert.match(postTemplate, /\[data-article-toc\] a\[href\^="#"\]/);
  assert.match(postTemplate, /aria-current', 'location'/);
  assert.match(indexTemplate, /\[data-blog-filter-form\]/);
  assert.match(indexTemplate, /matchesCategory/);
  assert.match(indexTemplate, /matchesSymptom/);
  assert.match(indexTemplate, /visibleCount/);
});

test("blog CSS styles FAQ as a static Q and A block", () => {
  const css = readFileSync(new URL("../blog/assets/blog.css", import.meta.url), "utf8");

  assert.match(css, /\.faq-section__intro\s*{[^}]*display:\s*grid;[^}]*gap:\s*8px;/s);
  assert.match(css, /\.faq-list\s*{[^}]*border-radius:\s*8px;[^}]*background:\s*#fff;/s);
  assert.match(css, /\.faq-item\s*\+\s*\.faq-item\s*{[^}]*border-top:\s*1px dashed/s);
  assert.match(css, /\.faq-item__question\s+\.faq-item__label\s*{[^}]*#f2c94c/s);
  assert.match(css, /\.faq-item__answer\s+\.faq-item__label\s*{[^}]*#8f79b9/s);
  assert.doesNotMatch(css, /\.faq-section__visual/);
  assert.doesNotMatch(css, /\.faq-item summary/);
});

test("replaceDirectoryAtomically keeps the current directory when new output generation fails", async () => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "hizakozou-build-blog-"));
  const targetDir = path.join(tempRoot, "posts");
  const targetFile = path.join(targetDir, "existing", "index.html");

  try {
    await fs.mkdir(path.dirname(targetFile), { recursive: true });
    await fs.writeFile(targetFile, "existing output", "utf8");

    await assert.rejects(
      replaceDirectoryAtomically(targetDir, async (stagingDir) => {
        const nextFile = path.join(stagingDir, "new-post", "index.html");
        await fs.mkdir(path.dirname(nextFile), { recursive: true });
        await fs.writeFile(nextFile, "new output", "utf8");
        throw new Error("simulated generation failure");
      }),
      /simulated generation failure/
    );

    assert.equal(await fs.readFile(targetFile, "utf8"), "existing output");
    await assert.rejects(fs.access(path.join(targetDir, "new-post", "index.html")));
  } finally {
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

test("checked-in generated blog posts stay in sync with box-type rules", () => {
  const data = JSON.parse(readFileSync(new URL("../data/blog-posts.json", import.meta.url), "utf8"));
  const sectionOpenings = html => [...html.matchAll(/<section class="article-section[^"]*"><h2[^>]*>/g)].map(match => match[0]);
  for (const post of data.posts) {
    const html = readFileSync(new URL(`../blog/posts/${post.slug}/index.html`, import.meta.url), "utf8");
    const expected = buildPostContent(data.site, post, []);
    assert.deepEqual(sectionOpenings(html), sectionOpenings(expected), `${post.slug}: generated section styles match the current headings`);
  }
});

test("generated blog pages use canonical root links instead of index.html", () => {
  const blogIndexHtml = readFileSync(new URL("../blog/index.html", import.meta.url), "utf8");
  const dailyCareHtml = readFileSync(new URL("../blog/posts/knee-pain-daily-care/index.html", import.meta.url), "utf8");

  for (const [pageName, pageHtml] of [
    ["blog/index.html", blogIndexHtml],
    ["blog/posts/knee-pain-daily-care/index.html", dailyCareHtml]
  ]) {
    assert.doesNotMatch(pageHtml, /(?:\.\.\/)+index\.html/, `${pageName} should not link to index.html`);
    assert.doesNotMatch(pageHtml, /\/index\.html/, `${pageName} should not link to /index.html`);
  }

  assert.match(blogIndexHtml, /href="\/access\.html"/);
  assert.match(blogIndexHtml, /href="\/symptoms\/"/);
  assert.match(dailyCareHtml, /<a href="\/">トップ<\/a>/);
  assert.match(dailyCareHtml, /href="\/symptoms\/"/);
});

test("knee-pain-daily-care article is indexable and aligned with squatting and seiza intent", () => {
  const html = readFileSync(new URL("../blog/posts/knee-pain-daily-care/index.html", import.meta.url), "utf8");

  assert.match(html, /<meta name="robots" content="index,follow">/);
  assert.match(html, /<link rel="canonical" href="https:\/\/hizakozou\.jp\/blog\/posts\/knee-pain-daily-care\/">/);
  assert.match(html, /<title>[^<]*しゃがむ・正座で膝が痛い[^<]*<\/title>/);
  assert.match(html, /<h1>[^<]*しゃがむ・正座で膝が痛い[^<]*<\/h1>/);

  const expectedSections = [
    "しゃがむとき、膝だけで頑張っていませんか？",
    "正座では、どのタイミングで痛みますか？",
    "立ち上がりで膝に負担が集まりやすい理由",
    "当院では、しゃがみ方や立ち方も見ていきます",
    "腫れや急な痛みがあるときは、先に整形外科へ",
    "いつ、どんな動きで痛むかを教えてください"
  ];

  for (const section of expectedSections) {
    assert.equal(html.includes(section), true, `article should include section: ${section}`);
  }
});

test("sitemap lists only canonical indexable URLs", () => {
  const sitemap = readFileSync(new URL("../sitemap.xml", import.meta.url), "utf8");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);

  assert.ok(locs.includes("https://hizakozou.jp/"));
  assert.ok(locs.includes("https://hizakozou.jp/blog/"));
  assert.ok(locs.includes("https://hizakozou.jp/blog/posts/knee-pain-daily-care/"));
  assert.ok(locs.includes("https://hizakozou.jp/symptoms/lower-back-pain.html"));
  assert.ok(locs.includes("https://hizakozou.jp/symptoms/sciatica.html"));
  assert.equal(locs.includes("https://hizakozou.jp/symptoms/shoulder-stiffness.html"), true);
  assert.equal(locs.includes("https://hizakozou.jp/symptoms/frozen-shoulder.html"), true);
  assert.equal(locs.includes("https://hizakozou.jp/symptoms/tmj.html"), true);
  assert.equal(locs.some((loc) => loc.endsWith("/index.html") || loc.endsWith("/blog.html")), false);
  assert.equal(new Set(locs).size, locs.length);
});

test("blog data site anchors use the canonical home URL", () => {
  const data = JSON.parse(readFileSync(new URL("../data/blog-posts.json", import.meta.url), "utf8"));

  assert.equal(data.site.contactAnchor, "/#contact");
  assert.equal(data.site.defaultEyecatch, "/image/knee-symptom-wide.webp");
});

test("article reference disclosure keeps sources accessible and TOC anchors valid", () => {
  const html = buildPostContent(site, {
    ...posts[0],
    cta: site.cta,
    layout: "readable-v3",
    sections: [
      { heading: "普段の使い方", body: ["必要な説明は本文に残します。"] },
      { heading: "参考資料", body: ["[確認できる資料](https://example.org/research)"] }
    ],
    faq: []
  }, []);

  assert.match(html, /<section class="article-references"><details>\s*<summary id="section-2">参考資料<\/summary>/);
  assert.match(html, /href="#section-2"/);
  assert.match(html, /href="https:\/\/example\.org\/research"/);
  assert.match(html, /<section class="article-section"><h2 id="section-1">普段の使い方<\/h2>/);
  assert.doesNotMatch(html, /<section class="article-references"><details[^>]*\bopen/);
});

test("standalone local MP4 links provide an accessible user-controlled video", () => {
  const input = '[腸腰筋の実演](/videos/iliopsoas-seated-self-care.mp4 "48秒の説明")';
  assert.deepEqual(parseMarkdownVideo(input), {title:"腸腰筋の実演",src:"/videos/iliopsoas-seated-self-care.mp4",caption:"48秒の説明"});
  const html = renderBody({body:['- 姿勢を確認',input,'ゆっくり動かします。']});
  assert.match(html, /<video class="article-video" controls playsinline preload="metadata"/);
  assert.match(html, /poster="\/videos\/iliopsoas-seated-self-care-poster\.webp"/);
  assert.match(html, /<source src="\/videos\/iliopsoas-seated-self-care\.mp4" type="video\/mp4">/);
  assert.match(html, /<track kind="captions"[^>]*\.ja\.vtt"[^>]*srclang="ja"/);
  assert.match(html, /aria-label="腸腰筋の実演"/);
  assert.match(html, /<figcaption>48秒の説明<\/figcaption>/);
  assert.ok(html.indexOf('</ul>') < html.indexOf('<video'));
  assert.ok(html.indexOf('</figure>') < html.indexOf('ゆっくり動かします。'));
  assert.doesNotMatch(html, /\bautoplay\b|<iframe/);
});

test("video embeds reject external paths and preserve ordinary links and images", () => {
  for (const input of ['[動画](https://example.org/clip.mp4)','[動画](/videos/../clip.mp4)','[動画](javascript:alert(1))','本文の中の[動画](/videos/clip.mp4)','[動画](/videos/clip.webm)']) assert.equal(parseMarkdownVideo(input),null);
  const html = renderBody({body:['[施術について](/msm.html)','![姿勢](/image/posture.webp "説明")']});
  assert.match(html, /href="\/msm\.html"/);
  assert.match(html, /src="\/image\/posture\.webp"/);
  assert.doesNotMatch(html, /<video/);
});

test("portrait source frames keep their full aspect ratio and escaped descriptions", () => {
  const html = renderBody({body:['![骨盤と太もも](/image/blog/sample/setup-portrait.webp "説明 <script>")']});
  assert.match(html, /article-body-figure--portrait/);
  assert.match(html, /width="720" height="1280"/);
  assert.match(html, /alt="骨盤と太もも"/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>/);
});

test("blog CSS suppresses native TOC markers for custom numbers", () => {
  const css = readFileSync(new URL("../blog/assets/blog.css", import.meta.url), "utf8");

  assert.match(css, /\.article-toc li\s*{[^}]*display:\s*block;[^}]*list-style:\s*none;/s);
});

test("blog CSS places the desktop side rail on the left and resets on mobile", () => {
  const css = readFileSync(new URL("../blog/assets/blog.css", import.meta.url), "utf8");

  assert.match(css, /\.article-layout\s*{[^}]*grid-template-columns:\s*300px minmax\(0,\s*760px\);/s);
  assert.match(css, /\.article-content\s*{[^}]*grid-column:\s*2;[^}]*min-width:\s*0;/s);
  assert.match(css, /\.article-side\s*{[^}]*grid-column:\s*1;[^}]*grid-row:\s*1;/s);
  assert.match(css, /@media \(max-width:\s*1024px\)\s*{[\s\S]*?\.article-content,\s*\.article-side\s*{[^}]*grid-column:\s*auto;[^}]*grid-row:\s*auto;/s);
});
