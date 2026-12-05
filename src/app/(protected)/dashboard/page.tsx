"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CorpusSearchPanel } from "@/components/corpus-search-panel";
import type { CorpusResult } from "@/lib/corpus";

type List = { id: string; name: string; description: string | null; _count: { entries: number } };
type Result = {
  expression: string;
  reading: string;
  meaning: string;
  partOfSpeech: string;
  exampleSentence: string;
};

export default function DashboardPage() {
  const router = useRouter();
  const [lists, setLists] = useState<List[]>([]);
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/lists", { signal: controller.signal }).then(async (response) => {
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      setLists((await response.json()).lists);
    }).catch(() => undefined);
    return () => controller.abort();
  }, [router]);

  async function createList(event: FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/lists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (response.ok) {
      setName("");
      const data = await response.json();
      setLists((current) => [...current, {
        ...data.list,
        _count: { entries: 0 },
      }]);
    } else {
      setMessage((await response.json()).error);
    }
  }

  async function search(event: FormEvent) {
    event.preventDefault();
    const response = await fetch(`/api/dictionary/search?q=${encodeURIComponent(query)}`);
    setResults((await response.json()).results);
  }

  async function saveResult(result: Result, listId: string) {
    const response = await fetch("/api/entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listId, ...result, sourceType: "dictionary_search" }),
    });
    setMessage(response.ok ? `${result.expression} 已加入词表` : (await response.json()).error);
    if (response.ok) {
      setLists((current) => current.map((list) =>
        list.id === listId
          ? { ...list, _count: { entries: list._count.entries + 1 } }
          : list,
      ));
    }
  }

  async function saveCorpusResult(result: CorpusResult, listId: string) {
    const firstExample = result.examples[0];
    const response = await fetch("/api/entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listId,
        expression: result.expression,
        reading: result.reading,
        meaning: result.meaning,
        partOfSpeech: result.partOfSpeech,
        exampleSentence: firstExample?.sentence,
        exampleTranslation: firstExample?.translation,
        commonUsage: result.examples.map((example) => `${example.context}: ${example.sentence}`).join("；"),
        sourceType: "corpus_search",
      }),
    });
    setMessage(response.ok ? `${result.expression} 已加入词表` : (await response.json()).error);
    if (response.ok) {
      setLists((current) => current.map((list) =>
        list.id === listId
          ? { ...list, _count: { entries: list._count.entries + 1 } }
          : list,
      ));
    }
  }

  return (
    <main className="page-shell">
      <div className="workspace-header">
        <div>
          <p className="eyebrow">YOMULAB / WORKSPACE</p>
          <h1 className="page-title">你的词汇工作台</h1>
        </div>
      </div>
      <section className="workspace-grid">
        <div className="panel" id="my-lists">
          <h2>我的词表</h2>
          <form className="inline-form" onSubmit={createList}>
            <input placeholder="新词表名称" value={name} onChange={(event) => setName(event.target.value)} required />
            <button className="button button-primary">新建</button>
          </form>
          {lists.map((list) => (
            <Link className="list-row" href={`/lists/${list.id}`} key={list.id}>
              <span>{list.name}</span><small>{list._count.entries} 词</small>
            </Link>
          ))}
        </div>
        <div className="panel">
          <h2>查询日语词语</h2>
          <form className="inline-form" onSubmit={search}>
            <input placeholder="例如：食べる、たべる" value={query} onChange={(event) => setQuery(event.target.value)} />
            <button className="button button-primary">查询</button>
          </form>
          {results.map((result) => (
            <article className="result-row" key={result.expression}>
              <div><strong>{result.expression}</strong><span>{result.reading} · {result.meaning}</span><small>{result.exampleSentence}</small></div>
              <select defaultValue="" onChange={(event) => event.target.value && void saveResult(result, event.target.value)}>
                <option value="">加入词表</option>
                {lists.map((list) => <option key={list.id} value={list.id}>{list.name}</option>)}
              </select>
            </article>
          ))}
          {message && <p className="muted-text">{message}</p>}
        </div>
      </section>
      <section className="panel corpus-panel" id="corpus">
        <CorpusSearchPanel lists={lists} onAdd={(result, listId) => void saveCorpusResult(result, listId)} />
      </section>
    </main>
  );
}
