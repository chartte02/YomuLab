import initSqlJs from "sql.js";
import { strToU8, zipSync } from "fflate";

const baseUrl = process.env.BASE_URL ?? "http://127.0.0.1:3100";
const suffix = Math.random().toString(36).slice(2, 10);
const userA = `smoke_a_${suffix}`;
const userB = `smoke_b_${suffix}`;
const password = "SmokeTest123!";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function cookieFrom(response) {
  return response.headers.get("set-cookie")?.split(";")[0] ?? "";
}

async function request(path, options = {}, cookie = "") {
  const headers = new Headers(options.headers);
  if (cookie) headers.set("cookie", cookie);
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers });
  const contentType = response.headers.get("content-type") ?? "";
  const body = contentType.includes("json")
    ? await response.json()
    : await response.text();
  return { response, body, cookie: cookieFrom(response) || cookie };
}

async function json(path, method, body, cookie = "") {
  return request(path, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }, cookie);
}

async function main() {
  const registered = await json("/api/auth/register", "POST", {
    username: userA,
    password,
  });
  assert(registered.response.status === 201, "注册用户 A 失败");
  const cookieA = registered.cookie;
  assert(cookieA, "注册没有返回 session cookie");

  const me = await request("/api/auth/me", {}, cookieA);
  assert(me.response.status === 200 && me.body.user.username === userA, "登录态查询失败");

  const initialProfile = await request("/api/profile", {}, cookieA);
  assert(
    initialProfile.response.status === 200 &&
      initialProfile.body.profile.username === userA &&
      initialProfile.body.profile.avatar.id === "torii",
    "个人资料读取失败",
  );
  const updatedProfile = await json("/api/profile", "PATCH", {
    displayName: "Smoke 学习者",
    bio: "API profile test",
    avatar: "sakura",
  }, cookieA);
  assert(
    updatedProfile.response.status === 200 &&
      updatedProfile.body.profile.displayName === "Smoke 学习者" &&
      updatedProfile.body.profile.avatar.id === "sakura",
    "个人资料更新失败",
  );

  const createdList = await json("/api/lists", "POST", { name: "Smoke List" }, cookieA);
  assert(createdList.response.status === 201, "创建词表失败");
  const listId = createdList.body.list.id;

  const addedEntry = await json("/api/entries", "POST", {
    listId,
    expression: "食べる",
    reading: "たべる",
    meaning: "吃",
    partOfSpeech: "动词",
    exampleSentence: "毎朝パンを食べます。",
    exampleTranslation: "每天早上吃面包。",
    commonUsage: "ご飯を食べる",
    pitchAccent: "0",
    sourceType: "dictionary_search",
  }, cookieA);
  assert(addedEntry.response.status === 201, "添加词条失败");
  const entryId = addedEntry.body.entry.id;

  const duplicateEntry = await json("/api/entries", "POST", {
    listId,
    expression: "食べる",
  }, cookieA);
  assert(duplicateEntry.response.status === 409, "重复词条没有被拒绝");

  const search = await request("/api/dictionary/search?q=%E9%A3%9F%E3%81%B9%E3%82%8B");
  assert(search.response.status === 200 && search.body.results[0].expression === "食べる", "词典查询失败");

  const updatedEntry = await json(`/api/entries/${entryId}`, "PATCH", {
    status: "learning",
    note: "API smoke test",
    audioUrl: "https://example.test/taberu.mp3",
  }, cookieA);
  assert(updatedEntry.response.status === 200 && updatedEntry.body.entry.status === "learning", "编辑词条失败");

  const reviewQueue = await request(`/api/review?listId=${listId}`, {}, cookieA);
  assert(
    reviewQueue.response.status === 200 &&
      reviewQueue.body.card.entry.id === entryId &&
      reviewQueue.body.card.reviewState.state === "New",
    "获取新复习卡失败",
  );

  const reviewed = await json("/api/review", "POST", {
    listId,
    entryId,
    rating: "good",
  }, cookieA);
  assert(
    reviewed.response.status === 200 &&
      reviewed.body.review.log.rating === "Good" &&
      reviewed.body.review.state.scheduledDays >= 0,
    "FSRS 复习记录失败",
  );

  const settings = await json("/api/review/settings", "PATCH", {
    listId,
    dailyNewLimit: 1,
    dailyReviewLimit: 20,
    desiredRetention: 0.9,
    maximumInterval: 36500,
    learningSteps: ["1m", "10m"],
    relearningSteps: ["10m"],
  }, cookieA);
  assert(settings.response.status === 200 && settings.body.settings.dailyNewLimit === 1, "复习设置失败");

  const suspended = await json("/api/review/control", "POST", {
    entryId,
    action: "suspend",
  }, cookieA);
  assert(suspended.response.status === 200 && suspended.body.state.suspended === true, "暂停复习卡失败");

  const reset = await json("/api/review/control", "POST", {
    entryId,
    action: "reset",
  }, cookieA);
  assert(reset.response.status === 200 && reset.body.state.state === "New" && reset.body.state.suspended === false, "重置复习卡失败");

  const imported = new FormData();
  imported.set("listId", listId);
  imported.set("file", new File([
    "expression\treading\tmeaning\tpitch_accent\tcommon_usage\texample_translation\n読む\tよむ\t读\t0\t本を読む\t读书\n食べる\tたべる\t吃\t0\tご飯を食べる\t吃饭\n",
  ], "smoke.tsv", { type: "text/tab-separated-values" }));
  const importResult = await request("/api/import", { method: "POST", body: imported }, cookieA);
  assert(importResult.response.status === 200, "文件导入请求失败");
  assert(importResult.body.job.successCount === 1 && importResult.body.job.errorCount === 1, "导入成功/重复统计错误");

  const SQL = await initSqlJs({
    locateFile: (file) => new URL(`../node_modules/sql.js/dist/${file}`, import.meta.url).pathname,
  });
  const apkgDatabase = new SQL.Database();
  apkgDatabase.run("CREATE TABLE col (models TEXT NOT NULL)");
  apkgDatabase.run("CREATE TABLE notes (mid INTEGER NOT NULL, flds TEXT NOT NULL, tags TEXT NOT NULL)");
  apkgDatabase.run("INSERT INTO col (models) VALUES (?)", [JSON.stringify({
    "1": {
      name: "Basic",
      flds: [{ name: "Front" }, { name: "Back" }, { name: "Audio" }],
    },
  })]);
  apkgDatabase.run(
    "INSERT INTO notes (mid, flds, tags) VALUES (?, ?, ?)",
    [1, ["勉強", "study", "[sound:taberu.mp3]"].join("\x1f"), "smoke::apkg"],
  );
  const apkgBytes = zipSync({
    "collection.anki21": apkgDatabase.export(),
    media: strToU8(JSON.stringify({ "0": "taberu.mp3" })),
    "0": strToU8("ID3 smoke audio"),
  });
  apkgDatabase.close();
  const apkgForm = new FormData();
  apkgForm.set("listId", listId);
  apkgForm.set("file", new File([apkgBytes], "smoke.apkg", { type: "application/zip" }));
  const apkgImport = await request("/api/import", { method: "POST", body: apkgForm }, cookieA);
  assert(
    apkgImport.response.status === 200 &&
      apkgImport.body.job.fileType === "apkg" &&
      apkgImport.body.job.successCount === 1,
    `APKG 导入失败: status=${apkgImport.response.status} body=${JSON.stringify(apkgImport.body)}`,
  );
  const importedEntries = await request(`/api/entries?listId=${listId}`, {}, cookieA);
  const importedAudioEntry = importedEntries.body.entries.find((entry) => entry.expression === "勉強");
  assert(
    importedAudioEntry?.audioUrl?.startsWith("/api/media/"),
    "APKG 音频没有生成受保护的媒体 URL",
  );
  const audioResponse = await fetch(`${baseUrl}${importedAudioEntry.audioUrl}`, {
    headers: { cookie: cookieA },
  });
  const audioBytes = new Uint8Array(await audioResponse.arrayBuffer());
  assert(
    audioResponse.status === 200 &&
      audioResponse.headers.get("content-type") === "audio/mpeg" &&
      new TextDecoder().decode(audioBytes) === "ID3 smoke audio",
    "导入的音频媒体无法通过受保护接口读取",
  );

  const exported = await request(`/api/export?listId=${listId}`, {}, cookieA);
  assert(exported.response.status === 200, "导出请求失败");
  assert(
    exported.body.includes("食べる") &&
      exported.body.includes("読む") &&
      exported.body.includes("勉強") &&
      exported.body.includes("pitch_accent") &&
      exported.body.includes("ご飯を食べる") &&
      exported.body.includes("https://example.test/taberu.mp3"),
    "导出内容缺失",
  );

  const registeredB = await json("/api/auth/register", "POST", {
    username: userB,
    password,
  });
  assert(registeredB.response.status === 201, "注册用户 B 失败");
  const cookieB = registeredB.cookie;
  const crossUserProfile = await request("/api/profile", {}, cookieB);
  assert(
    crossUserProfile.response.status === 200 &&
      crossUserProfile.body.profile.username === userB &&
      crossUserProfile.body.profile.avatar.id === "torii",
    "个人资料没有按用户隔离",
  );
  const crossUser = await request(`/api/lists/${listId}`, {}, cookieB);
  assert(crossUser.response.status === 404, "用户 B 可以访问用户 A 的词表");
  const crossUserMedia = await fetch(`${baseUrl}${importedAudioEntry.audioUrl}`, {
    headers: { cookie: cookieB },
  });
  assert(crossUserMedia.status === 404, "用户 B 可以访问用户 A 的导入音频");

  const loggedOut = await request("/api/auth/logout", { method: "POST" }, cookieA);
  assert(loggedOut.response.status === 200, "退出登录失败");
  const protectedAfterLogout = await request("/api/lists", {}, loggedOut.cookie);
  assert(protectedAfterLogout.response.status === 401, "退出后仍能访问受保护 API");

  console.log("API smoke test passed");
  console.log(`verified user isolation, CRUD, import, export, dictionary search, and logout at ${baseUrl}`);
}

main().catch((error) => {
  console.error(`API smoke test failed: ${error.message}`);
  process.exitCode = 1;
});
