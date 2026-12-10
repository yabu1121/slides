/*
 * 一覧ページ（dist/index.html）の見た目。
 *
 * デッキと同じ地の上に置く。約束はデッキ側の styles/index.css と揃えてある。
 *   ・地は白の上に方眼紙。28px の薄い線と 140px の濃い線の二層
 *   ・アクセントは空色 1 色だけ。面は --c-accent、文字は --c-accent-ink
 *   ・見出しは英数字 Space Grotesk 700 + 和文 Murecho 900。同じ行で重さが違う
 *   ・数字は全部 Space Grotesk か Geist Mono。これがこの資料の見分け方
 *   ・角は丸めない（デッキのコードブロックに合わせる）
 *
 * 遊びは 2 つだけ。増やすと方眼の上が散らかる。
 *   1. カードに重なる連番。hover で空色に変わる
 *   2. 触ったデッキが右の「のぞき窓」に大きく出る（表紙・題・日付・概要）
 *
 * 概要は .md の frontmatter の summary。無ければ出さない。
 */

/*
 * フッターに出すもの。portfolio / blog にも同じ内容を置いている
 * （リポジトリが別なので共有できない。増やすときは 3 箇所）。
 */
const SNS = [
  { label: 'X (Twitter)', href: 'https://x.com/papox_57', slug: 'x' },
  { label: 'GitHub', href: 'https://github.com/yabu1121', slug: 'github' },
  { label: 'Zenn', href: 'https://zenn.dev/yabu_p', slug: 'zenn' },
  { label: 'Speaker Deck', href: 'https://speakerdeck.com/hayato_1121', slug: 'speakerdeck', hidden: true },
  // simpleicons から LinkedIn は消えている（cdn.simpleicons.org/linkedin は 404）。
  // portfolio から持ってきた SVG を public/logos に置いて使う
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/hayato-nasu-4aa1ba411', icon: '/logos/linkedin.svg', hidden: true },
  { label: 'Instagram', href: 'https://www.instagram.com/squ1_nh', slug: 'instagram' },
  { label: 'Wantedly', href: 'https://www.wantedly.com/id/hayato_nasu_c', slug: 'wantedly', hidden: true },
]

// 画面に出すもの。伏せたいものは hidden を付ける（URL は残しておきたい）
const VISIBLE_SNS = SNS.filter((l) => !l.hidden)

const iconFor = (l) => (l.slug ? `https://cdn.simpleicons.org/${l.slug}` : l.icon)

/*
 * 自前で配っている書体。public/fonts の woff2 がそのまま配られる。
 * どれも SIL OFL 1.1 で、再配布には著作権表示とライセンス本文が要る。
 */
const FONTS = ['Murecho', 'Space Grotesk', 'M PLUS 2', 'Geist Mono', 'JetBrains Mono']

const OFL_URL = 'https://openfontlicense.org/open-font-license-official-text/'

// ライセンス表記は 3 サイト分を portfolio の 1 枚にまとめている
const PORTFOLIO_URL = process.env.NEXT_PUBLIC_PORTFOLIO_URL ?? 'https://www.y4bu.net'

// 著作権表示の年。ビルド時刻に依らせない（焼かれた年で固定されるため）
const COPYRIGHT_YEAR = 2026

import { readFileSync } from 'node:fs'
import { consentSnippet, insightsSnippet } from './consent-snippet.mjs'

/*
 * 3 サイト共通の骨組み（上の帯・面の幅・表題・動き）。
 * portfolio / blog と同じファイルを styles/ に置いてあり、そのまま <style> に埋める。
 * 一覧は 1 枚の HTML なので、別ファイルにして要求を 1 つ増やすより埋めた方が速い。
 */
const SHELL_CSS = readFileSync(new URL('../styles/site-shell.css', import.meta.url), 'utf8')

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// サムネが無いデッキはタイトルの頭を置く。空の箱を並べるより紙らしい
const initials = (title) => escapeHtml(String(title).replace(/\s/g, '').slice(0, 2))

/*
 * 絞り込みの棚。デッキに付いているタグを本数の多い順に並べる。
 *
 * **ページは 1 枚のまま、表示/非表示で絞る。** 公開側は静的ビルドなので
 * タグごとのページを作ると枚数だけ HTML が増える。デッキは数十本の
 * 規模なので、全部を 1 枚に置いて JS で隠す方が速いし作りも単純。
 * 選んだタグは ?tag= に残すので、URL で共有できる。
 */
const tagBar = (decks) => {
  const count = new Map()
  for (const deck of decks) {
    for (const tag of deck.tags ?? []) count.set(tag, (count.get(tag) ?? 0) + 1)
  }
  // タグが 1 つも無くても ALL だけは出す。blog と同じ帯の形を保つため

  const sorted = [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ja'))

  return `    <ul class="filters" id="filters">
      <li><button type="button" data-tag="" aria-pressed="true">ALL<span class="count">${decks.length}</span></button></li>
${sorted
  .map(
    ([tag, n]) =>
      `      <li><button type="button" data-tag="${escapeHtml(tag.toLowerCase())}" aria-pressed="false">${escapeHtml(tag)}<span class="count">${n}</span></button></li>`,
  )
  .join('\n')}
    </ul>`
}

const card = (deck) => {
  const thumb = deck.hasThumb
    ? `<img src="/thumbs/${deck.slug}.png" alt="" loading="lazy">`
    : `<span class="initials" aria-hidden="true">${initials(deck.title ?? deck.slug)}</span>`

  // 絞り込みに使うので、タグを小文字にして data に持たせる
  const data = escapeHtml((deck.tags ?? []).map((t) => t.toLowerCase()).join('\n'))

  // 右ののぞき窓に出す中身。カードには入りきらないので data に持たせる
  const peek = [
    ['title', deck.title ?? deck.slug],
    ['date', deck.date ? deck.date.replace(/-/g, '.') : ''],
    ['event', deck.event ?? ''],
    ['summary', deck.summary ?? ''],
    ['thumb', deck.hasThumb ? `/thumbs/${deck.slug}.png` : ''],
    // 窓に出す表記そのまま。絞り込み用の data-tags（小文字）とは別に持つ
    ['labels', (deck.tags ?? []).join('\n')],
  ]
    .map(([k, v]) => `data-${k}="${escapeHtml(v)}"`)
    .join(' ')

  return `      <li data-tags="${data}" ${peek}>
        <a class="card" href="/${deck.slug}/" title="${escapeHtml(deck.title ?? deck.slug)}">
          <span class="thumb">${thumb}</span>
          <span class="body">
            <span class="title">${escapeHtml(deck.title ?? deck.slug)}</span>
            <span class="meta">
              ${deck.date ? `<time datetime="${escapeHtml(deck.date)}">${escapeHtml(deck.date.replace(/-/g, '.'))}</time>` : ''}
              ${deck.event ? `<span class="event">${escapeHtml(deck.event)}</span>` : ''}
            </span>
          </span>
          <span class="arrow" aria-hidden="true">→</span>
        </a>
      </li>`
}

/*
 * のぞき窓。最初は先頭（いちばん新しい）デッキを出しておき、
 * 触ったカードの data-* で差し替える。差し替えは下の <script>。
 */
const searchForm = (cls) => `<form class="search ${cls}" role="search">
        <input type="search" class="q" placeholder="スライドを検索" aria-label="スライドを検索" autocomplete="off">
        <button type="submit">検索</button>
      </form>`

const peekPanel = (deck) => {
  const date = deck?.date ? deck.date.replace(/-/g, '.') : ''
  const body = deck
    ? `        <div class="peek" id="peek" aria-live="polite">
          <a class="card" id="peek-link" href="/${deck.slug}/">
            <span class="thumb">${deck.hasThumb ? `<img id="peek-img" src="/thumbs/${deck.slug}.png" alt="">` : `<img id="peek-img" alt="" hidden>`}</span>
          </a>
          <p class="peek-title" id="peek-title">${escapeHtml(deck.title ?? deck.slug)}</p>
          <p class="meta">
            <time id="peek-date"${date ? '' : ' hidden'}>${escapeHtml(date)}</time>
            <span class="event" id="peek-event"${deck.event ? '' : ' hidden'}>${escapeHtml(deck.event ?? '')}</span>
          </p>
          <p class="peek-summary" id="peek-summary"${deck.summary ? '' : ' hidden'}>${escapeHtml(deck.summary ?? '')}</p>
          <p class="tags" id="peek-tags"${(deck.tags ?? []).length ? '' : ' hidden'}>${(deck.tags ?? []).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</p>
          <a class="peek-open" id="peek-open" href="/${deck.slug}/">スライドを開く →</a>
        </div>`
    : ''
  return `      <aside class="pane">
        <div class="pane-in">
${body}
        </div>
      </aside>`
}

export const renderIndex = (decks) => `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Slides</title>
<meta name="description" content="発表資料の置き場">

<!--
  SNS に貼ったときの見え方。**画像は焼いたものを置く。**
  www と blog は Next がその場で描けるが、ここは静的なので
  scripts/make-og.mjs で 1 枚作って public/og に置いてある。
-->
<meta property="og:type" content="website">
<meta property="og:site_name" content="y4bu.net">
<meta property="og:title" content="スライド">
<meta property="og:description" content="発表資料の置き場">
<meta property="og:image" content="https://slides.y4bu.net/og/og.png">
<meta property="og:url" content="https://slides.y4bu.net/">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico">
<link rel="apple-touch-icon" href="/icon-192.png">
<link rel="stylesheet" href="/fonts.css">
<style>
:root {
  --c-bg: #ffffff;
  --c-surface: #f7f8fa;
  --c-ink: #16191d;
  --c-ink-2: #374151;
  --c-ink-3: #5f6b7a;
  --c-border: #d4d9df;
  --c-accent: #5bc5e8;
  --c-accent-ink: #1b7ea3;
  --c-accent-soft: #e6f6fc;
  --c-accent-deep: #2aa4cd;
  --c-grid: #f3f9fc;
  --c-grid-strong: #e8f3f9;
  --c-cover-band: #cbe9f5;
  --font-sans: "Space Grotesk", -apple-system, BlinkMacSystemFont, "Hiragino Sans",
    "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif;
  --font-display: "Space Grotesk", "Murecho", "M PLUS 2", -apple-system, "Hiragino Sans", sans-serif;
  --font-mono: "Geist Mono", "JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace;
  color-scheme: light;
}

* { box-sizing: border-box; }

/* 地。デッキと同じ方眼紙 */
/*
 * 縦の flex にして main を伸ばす。これでデッキが少なくても
 * フッターが画面の一番下に着く。
 * 左右の余白と面の幅は .s-shell（site-shell.css）が持つ。
 */
body {
  margin: 0;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  color: var(--c-ink);
  font-family: var(--font-sans);
  line-height: 1.75;
  background-color: var(--c-bg);
  background-image:
    linear-gradient(var(--c-grid-strong) 1px, transparent 1px),
    linear-gradient(90deg, var(--c-grid-strong) 1px, transparent 1px),
    linear-gradient(var(--c-grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--c-grid) 1px, transparent 1px);
  background-size: 140px 140px, 140px 140px, 28px 28px, 28px 28px;
}

/* ---- 共通の骨組み（site-shell.css） ------------------------------- */
${SHELL_CSS}

/*
 * 面。**flex: 1 が要る。** body を縦の flex にしたので、ここが伸びて
 * フッターを下まで押す。
 */
main.s-shell { flex: 1 0 auto; }

/* ---- カード ----------------------------------------------------- */
/*
 * **横 1 列ではなく格子に並べる。** デッキは増える前提なので、1 本ずつ
 * 横長に置くと数が増えるほど画面を送るだけになる。
 * 1 枚の幅は 240px から。入るだけ並べて、余りは伸ばす。
 */
/*
 * 左に検索・カテゴリ・格子、右に触ったデッキを大きく出す。blog の一覧と同じ形。
 *
 * **右は箱にも列にもしない。** 地の色も枠も付けず、方眼の上にそのまま置く。
 * 灰色の列にすると、全幅のフッターに途中で断ち切られて中途半端に見えるため。
 * 狭い画面では右を出さない。
 */
.browse {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(420px, 34%);
  gap: 56px;
}
.list { min-width: 0; padding: 40px 0 96px; }
.search-top { max-width: 28rem; }
#decks {
  list-style: none; margin: 0; padding: 0;
  display: grid;
  /* 1 枚 220px から。画面いっぱいに使うので、広い画面ほど列が増える */
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 24px 16px;
}

/*
 * 中身は送っても上に留まる。ただし留まれるのは一覧の下端までなので、
 * 一覧の下に中身 1 枚ぶんの余白を取り（.list の padding-bottom）、
 * 最後の行を触っても中身が切れないようにする。
 */
.pane-in {
  position: sticky; top: 58px;
  max-height: calc(100vh - 58px);
  overflow: hidden;
  padding: 40px 0;
}
.peek-title {
  margin: 24px 0 0;
  font-family: var(--font-display);
  font-weight: 900;
  font-size: 26px;
  line-height: 1.4;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.peek .meta { margin-top: 10px; font-size: 12px; }
.peek-summary {
  margin: 16px 0 0;
  font-size: 15px;
  line-height: 1.85;
  color: var(--c-ink-2);
  display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden;
}
.peek .tags { margin-top: 14px; }
.peek .tag { font-size: 11px; }
.peek-open {
  display: inline-block;
  margin-top: 24px;
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.06em;
  color: var(--c-accent-ink);
  text-decoration: none;
}
.peek-open:hover { text-decoration: underline; }
.peek [hidden] { display: none; }
/* 面の表紙は格子のカードと違って持ち上げない。動くのは左だけ */
.peek .card:hover .thumb { transform: none; box-shadow: none; }

@media (min-width: 961px) {
  .list { padding-bottom: min(calc(20vw + 320px), calc(100vh - 120px)); }
}
@media (max-width: 960px) {
  .browse { grid-template-columns: 1fr; }
  .pane { display: none; }
}

.card {
  position: relative;
  display: grid;
  grid-template-rows: auto 1fr;
  gap: 10px;
  text-decoration: none;
  color: inherit;
  /* 枠も地も置かない。表紙そのものが枠の代わりになる */
  transition: transform .18s;
}
.card:hover, .card:focus-visible, .card.is-active { outline: none; }


.thumb {
  display: grid; place-items: center;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background-color: var(--c-bg);
  background-image:
    linear-gradient(var(--c-grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--c-grid) 1px, transparent 1px);
  background-size: 28px 28px, 28px 28px;
  border: 1px solid var(--c-border);
  transition: border-color .2s, transform .3s var(--s-ease), box-shadow .3s var(--s-ease);
}
/* 触ると表紙が 1 枚めくれたように持ち上がる。portfolio / blog のカードと同じ動き */
.card:hover .thumb, .card:focus-visible .thumb, .card.is-active .thumb {
  border-color: var(--c-accent);
  box-shadow: 5px 5px 0 var(--s-band);
  transform: translate(-2px, -2px);
}
.thumb img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .6s var(--s-ease); }
.card:hover .thumb img, .card.is-active .thumb img { transform: scale(1.04); }
.initials {
  font-family: var(--font-display);
  font-weight: 900;
  font-size: 18px;
  color: var(--c-accent);
  letter-spacing: 0.02em;
}

.body { min-width: 0; }
.title {
  display: block;
  font-family: var(--font-display);
  font-weight: 900;
  font-size: 14px;
  line-height: 1.5;
  /* 長い表題は 1 行で畳む。全文は title 属性で出る。格子の高さと並びを揃えるため */
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color .18s;
}
.card:hover .title, .card:focus-visible .title, .card.is-active .title { color: var(--c-accent-ink); }
.meta {
  /* 日付と場所も 1 行に収める。場所が長ければ場所の側を畳む */
  display: flex; align-items: center; gap: 8px;
  min-width: 0;
  white-space: nowrap;
  margin-top: 5px;
  font-size: 11px;
  color: var(--c-ink-3);
}
.meta time { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }
.event {
  padding: 1px 6px;
  background: var(--c-accent-soft);
  color: var(--c-accent-ink);
  font-size: 10px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 矢印は出さない。格子では 1 枚ずつに付けると点が散らかる */
.arrow { display: none; }

/* ---- タグ -------------------------------------------------------- */
/* 囲いは付けない。格子では 1 枚ずつに箱が増えて散らかる */
.tags { display: flex; flex-wrap: wrap; gap: 4px 10px; margin: 12px 0 0; }
.tag {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.02em;
  color: var(--c-ink-3);
}

/* 絞り込みの棚。押した 1 つだけが効く。もう一度押すと全部に戻る */
/*
 * **囲いは付けない。** blog の絞り込みと同じ見せ方。
 * 現在地は色と下の芯だけで示す。
 */
.filters { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 20px; margin: 0 0 20px; padding: 0; list-style: none; }
.filters button {
  position: relative;
  border: 0;
  background: none;
  padding: 4px 0;
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.04em;
  color: var(--c-ink-3);
  cursor: pointer;
  transition: color 0.15s;
}
.filters button:hover { color: var(--c-accent-ink); }
.filters button[aria-pressed="true"] { color: var(--c-accent-ink); }
.filters button[aria-pressed="true"]::after {
  content: "";
  position: absolute; left: 0; right: 0; bottom: 0; height: 2px;
  background: var(--c-accent);
}
.filters .count { margin-left: 6px; color: var(--c-ink-3); }
#decks li[hidden] { display: none; }
.empty { margin: 0 0 24px; font-family: var(--font-mono); font-size: 12px; color: var(--c-ink-3); }

/* ---- フッター ---------------------------------------------------- */
/*
 * portfolio / blog と同じ並び。3 サイトの行き先・外部リンク・書体の表示。
 * 書体は public/fonts に woff2 を置いて自前配布しているので、名前と
 * ライセンスを出すのは **義理ではなく条件**（SIL OFL 2 項）。
 */
/*
 * 方眼は body の背景画像。ここに背景色を敷いてフッターだけ白無地にする
 * （portfolio と同じ地）。
 * 地は画面幅いっぱいに敷き、中身は .s-shell で面の幅に戻している。
 */
footer.site { border-top: 1px solid var(--c-border); padding: 48px 0; background: var(--c-bg); }
footer.site .cols { display: grid; gap: 56px; grid-template-columns: 1fr auto auto; }
footer.site h2 { margin: 0; font-family: var(--font-mono); font-size: 10px; font-weight: 400; letter-spacing: 0.1em; color: var(--c-ink-3); }
footer.site .who p:first-child { margin: 0; font-family: var(--font-display); font-size: 20px; font-weight: 700; letter-spacing: -0.02em; }
footer.site .who p:last-child { margin: 8px 0 0; max-width: 20rem; font-size: 13px; line-height: 1.625; color: var(--c-ink-2); }
footer.site ul { margin: 12px 0 0; padding: 0; list-style: none; display: grid; gap: 8px; }
footer.site a { color: inherit; text-decoration: none; font-size: 13px; display: flex; align-items: center; gap: 8px; }
footer.site a:hover { color: var(--c-accent-ink); }
footer.site a img { width: 13px; height: 13px; opacity: 0.45; transition: opacity 0.15s; }
footer.site a:hover img { opacity: 1; }
footer.site .legal { margin-top: 48px; border-top: 1px solid var(--c-border); padding-top: 20px; display: flex; flex-wrap: wrap; gap: 8px 24px; justify-content: space-between; font-family: var(--font-mono); font-size: 10px; line-height: 1.625; letter-spacing: 0.025em; color: var(--c-ink-3); }
footer.site .legal p { margin: 0; }
footer.site .legal a { display: inline; font-size: inherit; text-decoration: underline; }
@media (max-width: 640px) {
  footer.site .cols { grid-template-columns: 1fr; gap: 40px; }
  footer.site .elsewhere ul { grid-template-columns: 1fr 1fr; gap: 8px 24px; }
}

/* ---- 上の帯（左にカテゴリ、右に検索） --------------------------- */
.toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 24px; margin: 16px 0 24px; }
.toolbar .filters { margin: 0; }
.search { display: flex; }
.search input {
  flex: 1; min-width: 0;
  border: 1px solid var(--c-border); background: var(--c-bg);
  padding: 8px 12px; font: inherit; font-size: 13px; color: inherit;
  outline: none; transition: border-color .15s;
}
.search input:focus { border-color: var(--c-accent); }
.search button {
  flex-shrink: 0;
  border: 1px solid var(--c-border); border-left: 0; background: var(--c-bg);
  padding: 0 16px; font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.05em;
  color: var(--c-ink-3); cursor: pointer; transition: color .15s, border-color .15s;
}
.search button:hover { border-color: var(--c-accent); color: var(--c-accent-ink); }

@media (max-width: 640px) {
  /* 格子は auto-fill なので列は勝手に減る。ここでは 2 列を保証するだけ */
  #decks { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 12px; }
}

@media (prefers-reduced-motion: reduce) {
  .thumb, .thumb img, .title, .filters button { transition: none; }
  .card:hover .thumb, .card.is-active .thumb { transform: none; }
}
</style>
</head>
<body>
  <div class="s-band"></div>

  <header class="s-topbar">
    <button type="button" class="s-burger" id="burger" aria-label="メニューを開く" aria-expanded="false">
      <span aria-hidden="true"><i></i><i></i><i></i></span>
    </button>
    <a class="s-mark" href="/">slides</a>
    <nav class="s-crumbs" aria-label="現在地"><span><span aria-hidden="true">/</span><b>一覧</b></span></nav>
    <nav class="s-sites" aria-label="サイト">
      <a href="${PORTFOLIO_URL}">portfolio</a>
      <a href="https://blog.y4bu.net">blog</a>
      <a href="/" aria-current="page">slides</a>
    </nav>
  </header>

  <button type="button" class="s-veil" id="veil" aria-label="メニューを閉じる" tabindex="-1"></button>

  <nav class="s-drawer" id="drawer" inert>
    <div class="s-drawer-head">
      <a href="/">slides</a>
      <button type="button" id="drawer-close" aria-label="メニューを閉じる">✕</button>
    </div>
    <ul class="s-drawer-nav">
      <li><a href="/" aria-current="page">一覧</a></li>
    </ul>
    <div class="s-drawer-sites">
      <p>OTHER SITES</p>
      <ul>
        <li><a href="${PORTFOLIO_URL}">portfolio ↗</a></li>
        <li><a href="https://blog.y4bu.net">blog ↗</a></li>
      </ul>
    </div>
  </nav>

  <main class="s-shell s-wide">
    <!--
      表題は上の帯（slides / 一覧）に出ているので、大きな表題は置かない。
      左上に検索、その下にカテゴリ。blog の一覧と同じ並び・同じ大きさ。
    -->
    <div class="browse">
      <div class="list">
      ${searchForm('search-top')}
        <div class="toolbar">
${tagBar(decks)}
        </div>
        <ul id="decks">
${decks.map((deck) => card(deck)).join('\n')}
        </ul>

        <p class="empty" id="empty" hidden>条件に合うスライドはありません</p>
      </div>

${peekPanel(decks[0])}
    </div>

  </main>

    <footer class="site">
      <div class="s-shell s-wide">
      <div class="cols">
        <div class="who">
          <p>y4bu.net</p>
          <p>作ったもの・書いたもの・話したものの置き場です。</p>
        </div>

        <nav>
          <h2>SITES</h2>
          <ul>
            <li><a href="https://www.y4bu.net">portfolio</a></li>
            <li><a href="https://blog.y4bu.net">blog</a></li>
            <li><a href="/">slides</a></li>
          </ul>
        </nav>

        <nav class="elsewhere">
          <h2>ELSEWHERE</h2>
          <ul>
${VISIBLE_SNS.map((l) => `            <li><a href="${l.href}" target="_blank" rel="me noreferrer"><img src="${iconFor(l)}" alt="" width="13" height="13" loading="lazy">${l.label}</a></li>`).join('\n')}
          </ul>
        </nav>
      </div>

      <div class="legal">
        <p>© ${COPYRIGHT_YEAR} hayato</p>
        <p>Fonts: ${FONTS.join(' / ')} — <a href="${OFL_URL}" target="_blank" rel="noreferrer">SIL Open Font License 1.1</a> · <a href="${PORTFOLIO_URL}/licenses">ライセンス</a> · <a href="${PORTFOLIO_URL}/privacy">cookie</a></p>
      </div>
      </div>
    </footer>



<script>
  // 上の帯の引き出し。www / blog / admin と同じ振る舞い
  const burger = document.getElementById('burger')
  const drawer = document.getElementById('drawer')
  const veil = document.getElementById('veil')

  const setOpen = (open) => {
    drawer.classList.toggle('is-open', open)
    // 閉じているときは inert。画面の外に出しているだけなので、Tab で入れてしまう
    if (open) drawer.removeAttribute('inert')
    else drawer.setAttribute('inert', '')
    // 幕は消さずに透明にしてある（ふわっと出すため）。出し入れは class で
    veil.classList.toggle('is-open', open)
    veil.tabIndex = open ? 0 : -1
    burger.setAttribute('aria-expanded', String(open))
  }

  burger.addEventListener('click', () => setOpen(true))
  veil.addEventListener('click', () => setOpen(false))
  document.getElementById('drawer-close').addEventListener('click', () => setOpen(false))

  // 遊び 3。キーボードだけで開ける。マウスを触っている間は邪魔をしない
  const cards = [...document.querySelectorAll('#decks .card')]
  let at = -1

  const move = (step) => {
    at = Math.max(0, Math.min(cards.length - 1, at < 0 ? 0 : at + step))
    cards.forEach((c, i) => c.classList.toggle('is-active', i === at))
    cards[at].scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    show(cards[at])
  }

  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    // 検索欄に打っている間は j / k を奪わない
    if (e.target.closest && e.target.closest('input, textarea')) return
    if (e.key === 'j' || e.key === 'ArrowDown') { e.preventDefault(); move(1) }
    else if (e.key === 'k' || e.key === 'ArrowUp') { e.preventDefault(); move(-1) }
    else if (e.key === 'Enter' && at >= 0) cards[at].click()
    else if (e.key === 'Escape') { setOpen(false); at = -1; cards.forEach((c) => c.classList.remove('is-active')) }
  })

  /*
   * タグの絞り込み。選んだタグを持つ li だけ残す。
   * 選んだものは ?tag= に残すので、URL をそのまま渡せる。
   */
  const filters = document.getElementById('filters')
  const items = [...document.querySelectorAll('#decks > li')]
  const empty = document.getElementById('empty')
  // 検索欄は 2 つある（広い画面は右の面、狭い画面は左の帯）。打った方の値で絞り、もう片方にも写す
  const qs = [...document.querySelectorAll('.search .q')]
  let query = ''
  let tag = ''

  const apply = () => {
    const words = query.trim().toLowerCase().split(/\\s+/).filter(Boolean)
    let shown = 0
    for (const li of items) {
      const d = li.dataset
      // data-tags は小文字の改行区切り。部分一致を避けるため行で比べる
      const tagOk = !tag || (d.tags || '').split('\\n').includes(tag)
      // 検索は題・概要・場所・タグのどれかに全部の語が入っていれば当たり
      const hay = [d.title, d.summary, d.event, d.tags].join(' ').toLowerCase()
      const qOk = words.every((w) => hay.includes(w))
      li.hidden = !(tagOk && qOk)
      if (!li.hidden) shown++
    }
    empty.hidden = shown > 0
    for (const b of filters.querySelectorAll('button')) {
      b.setAttribute('aria-pressed', String(b.dataset.tag === tag))
    }
    // 隠れたカードが選ばれたままにならないよう、キーボードの選択は解除する
    at = -1
    cards.forEach((c) => c.classList.remove('is-active'))
    // 窓には見えている先頭を出す
    const first = items.find((li) => !li.hidden)
    if (first) show(first.querySelector('.card'))
  }

  // 同じものをもう一度押したら解除。選んだものは ?tag= に残す
  filters.addEventListener('click', (e) => {
    const button = e.target.closest('button')
    if (!button) return
    tag = button.getAttribute('aria-pressed') === 'true' ? '' : button.dataset.tag
    const url = new URL(location.href)
    if (tag) url.searchParams.set('tag', tag)
    else url.searchParams.delete('tag')
    history.replaceState(null, '', url)
    apply()
  })

  // 打つたびに絞る。静的な 1 枚のページなので、送信してもページは移らない
  for (const input of qs) {
    input.addEventListener('input', () => {
      query = input.value
      for (const other of qs) if (other !== input) other.value = query
      apply()
    })
  }
  for (const form of document.querySelectorAll('form.search')) {
    form.addEventListener('submit', (e) => { e.preventDefault(); apply() })
  }

  const initial = (new URLSearchParams(location.search).get('tag') || '').toLowerCase()
  // URL に知らないタグが入っていたら全部出す
  // show はこの下で定義しているので、読み終わってから当てる
  if (initial && filters.querySelector('button[data-tag="' + CSS.escape(initial) + '"]')) queueMicrotask(() => { tag = initial; apply() })

  // 触ったデッキを右ののぞき窓に出す。中身は li の data-* に持たせてある
  const peekEl = document.getElementById('peek')
  const show = (card) => {
    if (!peekEl) return
    const d = card.parentElement.dataset
    const href = card.getAttribute('href')
    const img = document.getElementById('peek-img')
    if (d.thumb) { img.src = d.thumb; img.hidden = false } else img.hidden = true
    document.getElementById('peek-title').textContent = d.title
    for (const k of ['date', 'event', 'summary']) {
      const el = document.getElementById('peek-' + k)
      el.textContent = d[k] || ''
      el.hidden = !d[k]
    }
    const tagsEl = document.getElementById('peek-tags')
    const labels = (d.labels || '').split('\\n').filter(Boolean)
    tagsEl.replaceChildren(...labels.map((t) => Object.assign(document.createElement('span'), { className: 'tag', textContent: t })))
    tagsEl.hidden = labels.length === 0
    document.getElementById('peek-link').href = href
    document.getElementById('peek-open').href = href
  }

  // マウスで触ったらキーボードの選択は解除する。2 つ光っていると分からない
  cards.forEach((c, i) => {
    c.addEventListener('mouseenter', () => {
      at = i
      cards.forEach((x, j) => x.classList.toggle('is-active', j === i))
      show(c)
    })
    c.addEventListener('focus', () => show(c))
  })
</script>
${consentSnippet({ kind: 'page', target: 'slides:/' })}
${insightsSnippet()}
</body>
</html>
`
