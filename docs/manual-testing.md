# YomuLab Manual Acceptance Tests

These checks require the local database and a running development server.

## Start

```bash
cp .env.example .env
npx prisma db push
npm run dev -- --hostname 127.0.0.1 --port 3100
```

Open `http://127.0.0.1:3100`.

## Navigation and Layout

1. After login, confirm the left navigation separates **核心功能** from **扩展模块**.
2. Confirm **学习模式** is a separate core navigation item.
3. Click **我的词表** and confirm it opens `/lists` rather than relying on a dashboard anchor.
4. Confirm the account name, **个人中心 / 复习设置**, and logout appear at the bottom of the sidebar on desktop.
5. Confirm **阅读材料** opens `/reading`; **语料库** opens `/corpus`; **复习中心** opens `/review`.
6. Resize the browser below 760px and confirm the sidebar becomes a horizontal navigation bar.

## Core Flow

1. Open **注册**, create a username of 3-32 ASCII letters, numbers, or `_`, and a password of at least 8 characters.
2. Confirm `/dashboard` opens and **我的词表** is initially empty.
3. Click **我的词表**, create a list named `日语测试`, and confirm it appears as a separate list card.
4. Open the list card and confirm it uses a compact table with `食べる`, `たべる`, meaning, status, and actions.
5. Return to `/dashboard`, search `食べる`, and choose `日语测试` in **加入词表**.
6. Use **搜索词条** and **状态** to filter the table.
7. Click **编辑**, change the status and note, save, refresh, and confirm both changes persist.
8. Click **删除**, confirm the browser confirmation, and verify the row disappears.
9. Click **进入学习模式** and confirm it opens `/study?listId=...`.
10. Click **导出 Anki TSV** and confirm the downloaded file contains the header and entry fields.

## Corpus Search

1. From `/dashboard`, scroll to the embedded **语料库查询** panel and confirm it remains available on the workbench.
2. Click the sidebar **语料库** link and confirm `/corpus` shows only corpus search content, without **我的词表**, list cards, or vocabulary-management controls.
3. On either page, leave **语料库数据源** as **本地语料**, search `食べる`, and confirm the N5 result shows the word, `たべる`, `to eat`, part of speech, and multiple Japanese-English examples.
4. Search `べんきょう`, `library`, or `短い` and confirm reading, meaning, and sentence-text matching work.
5. Select **Tatoeba 在线**, search `食べる`, and confirm the result header reports `Tatoeba` when the network is available.
6. Temporarily disable network access or use an unavailable Tatoeba endpoint, search again, and confirm a fallback message appears and local examples are returned.
7. On `/dashboard`, click **加入 <词表名称>** and confirm the existing vocabulary-add flow still works; this control must not appear on `/corpus`.
8. Search an unknown word and confirm the empty-state message appears without changing existing vocabulary.

Optional full corpus data and the Tatoeba attribution/configuration notes are documented in
[`resources/corpus/README.md`](../resources/corpus/README.md). Do not commit large
exports; leave `YOMULAB_CORPUS_FILE` empty for the default OpenJLPT N5 corpus.

## Review Center

1. Click the sidebar **复习中心** and confirm it opens `/review` without showing vocabulary-management controls.
2. Confirm the four summary cards show today's remaining new words, remaining reviews, currently available cards, and completion status.
3. Confirm each vocabulary list shows total entries, new, due, learning, mastered, and today's reviewed counts.
4. Click **开始学习** on a list and confirm it opens `/study?listId=...` with the existing FSRS study flow.
5. Complete one card in **学习模式**, return to `/review`, and confirm today's reviewed count and recent activity update.
6. Open `/review` while logged out and confirm the protected route redirects to `/login`.

## Reading Material URL Fetch

1. Log in and open **阅读材料** from the left navigation. Confirm it opens `/reading`, not the dashboard.
2. Paste a public, unauthenticated Japanese article URL into **文章网址**, then click **开始解析**.
3. Confirm the page shows the extracted title, site/author metadata when available, Japanese paragraphs, and **打开原网页**.
4. Select a Japanese word such as `勉強` in the article. Click **查词：勉強** and confirm reading, meaning, part of speech, and an example sentence appear.
5. Submit `file:///etc/passwd`, `http://localhost:3000`, or `http://127.0.0.1:8080`. Confirm the request is rejected with an explanatory error and no article is rendered.
6. Submit a page that requires login, a CAPTCHA, or client-side JavaScript. Confirm YomuLab reports that the article could not be extracted instead of executing the target page.
7. Refresh the page and confirm the transient article is cleared; the first version intentionally does not save reading materials.

The reader accepts public `http`/`https` pages only. It does not bypass access controls,
run target-page JavaScript, crawl a site, or support EPUB/TXT/SRT uploads. Server-side
fetches have an 8-second timeout and a 2 MB response limit, so it reads only one bounded
HTML response rather than downloading an entire site. If the local machine needs a proxy,
set `YOMULAB_HTTP_PROXY="http://127.0.0.1:7897"` in `.env` and restart `npm run dev`.

## Import

Use the repository example `public/examples/yomulab-sample-vocabulary.tsv`, or create `sample.tsv`:

```tsv
expression	reading	meaning	part_of_speech	example_sentence	example_translation	pitch_accent	common_usage	audio_url
読む	よむ	读	动词	本を読む。	读书。	0	読書	
食べる	たべる	吃	动词	ご飯を食べる。	吃饭。	0	朝ご飯を食べる	
```

Upload it from the list page. Confirm the result reports one success and one duplicate error. Refresh and confirm only `読む` was added.

The study ratings are persisted through the local FSRS scheduler and review logs; the current scope does not include full Anki collection synchronization.

## Isolation and Logout

1. Register a second user in a private browser window.
2. Confirm the second user cannot open the first user's list.
3. Log out and confirm `/dashboard` redirects to `/login`.

## AnkiConnect

With Anki and AnkiConnect running, verify the health endpoint reports available.
With Anki stopped, verify it reports unavailable while TSV export still works.

In **学习模式**, click **发送到 Anki**. With AnkiConnect available, confirm the note is created in the current list name deck using the `Basic` model. With AnkiConnect unavailable, confirm a clear connection message appears and the local review card remains usable.

## Independent Study Mode

1. Open **学习模式** from the sidebar.
2. Select a personal vocabulary list and confirm its new-card and due-card counts appear.
3. Confirm only the Japanese prompt is visible, then click **显示答案**.
4. Confirm the answer shows reading, meaning, example sentence, common usage, pitch accent, and audio control when present.
5. Click **重来 / 困难 / 良好 / 简单**, then confirm a next-review message and another eligible card appear.
6. Click the pronunciation button and confirm Japanese browser speech is invoked when available.
7. Click **暂停这张卡**, refresh the queue, and confirm it is not selected.
8. Click **重置为新卡** when available and confirm it returns to the new-card queue.
9. With AnkiConnect available, click **发送到 Anki** and confirm the note is created. With Anki unavailable, confirm local review still works.

## Personal Center and Review Scheduler

1. Open **个人中心 / 复习设置** from the bottom-left sidebar.
2. Confirm the **个人资料** section shows the username, display name, bio, and built-in avatar choices.
3. Choose the `樱花` avatar, set a display name and bio, save, refresh, and confirm the sidebar avatar and name update.
4. Click the bottom-left avatar or display name and confirm it opens `/settings`.
5. Select a vocabulary list and confirm the current review values load.
6. Set **每日新词数**, **每日复习数**, **目标记忆率**, **最大间隔**, **学习步骤**, and **重新学习步骤**, then save.
7. Return to **学习模式**, refresh, and confirm the selected list uses the saved settings.
8. Confirm the study header shows today's new/review progress and remaining quota.
9. Set **每日新词数** to `1`, save, answer one new card, and confirm the new-card quota is exhausted.
10. Test all four ratings and confirm each rating produces a scheduler result when applicable.
11. With `YOMULAB_TIMEZONE=Asia/Shanghai`, review around `23:59` and `00:01` local time to confirm the next local day starts a new quota.

The current scheduler is an Anki-like FSRS core: daily quotas, due ordering,
learning/relearning steps, four ratings, suspend/reset, and review logs. Full
Anki parity such as sibling burying, leech handling, filtered decks, custom
study, and collection-history synchronization is intentionally not included.

### Review center progress

1. Open **复习中心** from the left navigation.
2. Confirm **今日计划完成度** shows separate progress bars for new cards and due reviews.
3. Open a list card and confirm it shows **掌握率** and **今日完成度** progress bars.
4. Click **开始学习**, answer a card, return to **复习中心**, and confirm the relevant progress value updates.
5. Refresh the page and confirm the values remain consistent with the review history.
6. Confirm a user can only see progress for their own vocabulary lists.

## N4/N5 Anki Import Fixture

Recommended external decks for manual testing:

- `5mdld/anki-jlpt-decks`: https://github.com/5mdld/anki-jlpt-decks/releases
- `vitalii-bekshnev/jlpt-anki-decks`: https://github.com/vitalii-bekshnev/jlpt-anki-decks/releases
- `jamsinclair/open-anki-jlpt-decks` (CSV source): https://github.com/jamsinclair/open-anki-jlpt-decks

YomuLab now accepts `.apkg`, CSV, and TSV. To test an N4/N5 deck:

1. Download the N4 or N5 `.apkg` release asset.
2. In YomuLab, create a list named `JLPT N5 外部导入` or `JLPT N4 外部导入`.
3. Upload the `.apkg` file directly from the list page.
4. Confirm the import count, duplicate handling, readings, meanings, Anki tags, and status filtering.
5. Open **学习模式** and confirm imported tags or unmapped fields appear under **导入信息 / 我的备注**.
6. For a Basic deck with only `Front`/`Back`, YomuLab uses the front as the word and infers reading/词性/释义 from common Basic back formats when possible.
7. For a deck with media, reveal a card and click the pronunciation button. Confirm the imported audio plays instead of browser speech synthesis.
8. Card templates and original Anki review history are not imported into FSRS; referenced audio/image files are stored per import and served only to the owning user.

### Real audio deck

Use the locally managed fixture in
[`resources/anki/README.md`](../resources/anki/README.md), downloaded from the
`fafner8/Manabi` release `v1.9`:

1. Download `Manabi.v.1.9.1.apkg` into `resources/anki/fixtures/`.
2. Upload it to a new list. The package is about 108 MB, so allow the import to finish.
3. Expected parser observations: 2,737 notes, modern `collection.anki21b`, zstd media index, word/sentence audio, furigana, example translations, pitch numbers, and pitch SVG fields.
4. Open **学习模式**, reveal `すみません` or `何`, verify reading, meaning, pitch number, example data, and audio playback.
5. In a second account, try the same media URL and confirm it returns 404.

This is a community deck, not an official Anki or JLPT release. Check the source project's credits and usage terms before redistribution. Anki's official project is the format/runtime reference, not a guaranteed official Japanese vocabulary content provider.

Quick download on Linux/macOS from the repository root:

```bash
mkdir -p resources/anki/fixtures
curl -L --fail -o resources/anki/fixtures/Manabi.v.1.9.1.apkg \
  https://github.com/fafner8/Manabi/releases/download/v1.9/Manabi.v.1.9.1.apkg
```

If GitHub needs the local proxy used during development:

```bash
curl --proxy http://127.0.0.1:7897 -L --fail \
  -o resources/anki/fixtures/Manabi.v.1.9.1.apkg \
  https://github.com/fafner8/Manabi/releases/download/v1.9/Manabi.v.1.9.1.apkg
```

After downloading, verify the file before uploading:

```bash
ls -lh resources/anki/fixtures/Manabi.v.1.9.1.apkg
unzip -t resources/anki/fixtures/Manabi.v.1.9.1.apkg
```

Every feature handoff should end with a frontend acceptance block containing:

- URL or navigation entry point.
- Exact clicks, inputs, and test fixture.
- Expected visible result and persistence result after refresh.
- Authentication or cross-user isolation checks.
- Any browser, Anki, audio, or external-service step that automation did not verify.

## Automated Checks

```bash
npm test
npm run test:api
npm run lint
npx tsc --noEmit
npm run build
```

`test:api` requires an already running server and writes temporary users and lists to the local SQLite database.
