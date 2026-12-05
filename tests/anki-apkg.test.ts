import initSqlJs from "sql.js";
import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { parseApkg, parseModernMediaIndex } from "@/lib/anki-apkg";

async function makeCollection() {
  const SQL = await initSqlJs({
    locateFile: (file) => require.resolve(`sql.js/dist/${file}`),
  });
  const database = new SQL.Database();
  const models = {
    "1": {
      name: "Japanese Basic",
      flds: [
        { name: "Front" },
        { name: "Reading" },
        { name: "Meaning" },
        { name: "Example" },
        { name: "Audio" },
        { name: "Extra" },
      ],
    },
  };
  database.run("CREATE TABLE col (models TEXT NOT NULL)");
  database.run("CREATE TABLE notes (mid INTEGER NOT NULL, flds TEXT NOT NULL, tags TEXT NOT NULL)");
  database.run("INSERT INTO col (models) VALUES (?)", [JSON.stringify(models)]);
  database.run(
    "INSERT INTO notes (mid, flds, tags) VALUES (?, ?, ?)",
    [
      1,
      [
        "食べる",
        "たべる",
        "<b>吃</b>",
        "ご飯を食べる。<br>吃饭。",
        "[sound:taberu.mp3]",
        "N5 高频",
      ].join("\x1f"),
      " jlpt::N5 ",
    ],
  );
  return database.export();
}

describe("Anki APKG parser", () => {
  it("maps a real Basic-style note into YomuLab vocabulary fields", async () => {
    const collection = await makeCollection();
    const packageBytes = zipSync({
      "collection.anki21": collection,
      media: strToU8(JSON.stringify({ "0": "taberu.mp3" })),
      "taberu.mp3": strToU8("fake audio"),
    });

    const result = await parseApkg(packageBytes);

    expect(result.notes).toHaveLength(1);
    expect(result.notes[0]).toMatchObject({
      expression: "食べる",
      reading: "たべる",
      meaning: "吃",
      exampleSentence: "ご飯を食べる。\n吃饭。",
      note: expect.stringContaining("N5 高频"),
    });
    expect(result.notes[0].note).toContain("Anki 音频: taberu.mp3");
    expect(result.notes[0].mediaFiles).toEqual(["taberu.mp3"]);
    expect(result.media).toEqual([{ fileName: "taberu.mp3", content: expect.any(Uint8Array) }]);
  });

  it("reads modern Anki media index entries from its protobuf wire format", () => {
    const name = new TextEncoder().encode("word_taberu.mp3");
    const encoded = new Uint8Array([0x2a, name.length, ...name, 0x10, 0x80, 0x01]);

    expect(parseModernMediaIndex(encoded)).toEqual(["word_taberu.mp3"]);
  });

  it("rejects packages without an Anki collection", async () => {
    await expect(parseApkg(zipSync({ media: strToU8("{}") }))).rejects.toThrow(
      "APKG 中没有可识别的 collection",
    );
  });

  it("extracts reading and part of speech from a Basic back field", async () => {
    const collection = await makeCollectionWithBack("はな\n<i>noun</i> nose");
    const packageBytes = zipSync({ "collection.anki21": collection });

    const result = await parseApkg(packageBytes);

    expect(result.notes[0]).toMatchObject({
      expression: "鼻",
      reading: "はな",
      partOfSpeech: "noun",
      meaning: "nose",
    });
  });
});

async function makeCollectionWithBack(back: string) {
  const SQL = await initSqlJs({
    locateFile: (file) => require.resolve(`sql.js/dist/${file}`),
  });
  const database = new SQL.Database();
  database.run("CREATE TABLE col (models TEXT NOT NULL)");
  database.run("CREATE TABLE notes (mid INTEGER NOT NULL, flds TEXT NOT NULL, tags TEXT NOT NULL)");
  database.run("INSERT INTO col (models) VALUES (?)", [JSON.stringify({
    "1": { name: "Basic", flds: [{ name: "Front" }, { name: "Back" }] },
  })]);
  database.run(
    "INSERT INTO notes (mid, flds, tags) VALUES (?, ?, ?)",
    [1, ["鼻", back].join("\x1f"), ""],
  );
  return database.export();
}
