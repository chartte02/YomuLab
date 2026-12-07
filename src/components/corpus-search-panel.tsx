"use client";

import { FormEvent, useState } from "react";
import type { CorpusResult, CorpusSource } from "@/lib/corpus";

type CorpusList = { id: string; name: string };

export function CorpusSearchPanel({
  lists,
  onAdd,
  showAdd = true,
}: {
  lists?: CorpusList[];
  onAdd?: (result: CorpusResult, listId: string) => void;
  showAdd?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CorpusResult[]>([]);
  const [message, setMessage] = useState("");
  const [source, setSource] = useState<CorpusSource>("local");
  const [activeSource, setActiveSource] = useState<CorpusSource>("local");

  async function search(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    const response = await fetch(
      `/api/corpus/search?q=${encodeURIComponent(query)}&source=${source}`,
    );
    if (!response.ok) {
      setMessage("语料库查询失败，请稍后重试");
      return;
    }
    const data = await response.json() as {
      results: CorpusResult[];
      source: CorpusSource;
      fallback?: boolean;
    };
    setResults(data.results);
    setActiveSource(data.source);
    if (data.fallback) setMessage("在线语料库暂时不可用，已切换到本地语料");
  }

  return (
    <div>
      <div className="panel-heading">
        <div>
          <p className="eyebrow">CORPUS / CONTEXT</p>
          <h2>语料库查询</h2>
        </div>
        <span className="panel-kicker">{activeSource === "tatoeba" ? "Tatoeba" : "本地例句"}</span>
      </div>
      <p className="muted-text">按单词、读音、释义或例句搜索，并比较不同语境中的用法。</p>
      <form className="inline-form corpus-search-form" onSubmit={search}>
        <label>
          <span>语料库查询</span>
          <input
            aria-label="语料库查询"
            placeholder="例如：食べる、べんきょう、图书馆"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label>
          <span>语料库数据源</span>
          <select
            aria-label="语料库数据源"
            value={source}
            onChange={(event) => setSource(event.target.value as CorpusSource)}
          >
            <option value="local">本地语料</option>
            <option value="tatoeba">Tatoeba 在线</option>
          </select>
        </label>
        <button className="button button-primary">搜索例句</button>
      </form>
      {results.map((result) => (
        <article className="corpus-result" key={result.expression}>
          <div className="corpus-result-heading">
            <div>
              <strong>{result.expression}</strong>
              <span>{result.reading} · {result.meaning} · {result.partOfSpeech}</span>
            </div>
            {showAdd && lists && onAdd && (
              <div className="corpus-add-actions">
                {lists.map((list) => (
                  <button
                    className="text-button"
                    key={list.id}
                    type="button"
                    onClick={() => onAdd(result, list.id)}
                  >
                    加入 {list.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="corpus-examples">
            {result.examples.map((example) => (
              <div className="corpus-example" key={`${result.expression}-${example.sentence}`}>
                <div>
                  <strong>{example.sentence}</strong>
                  <span>{example.translation}</span>
                </div>
                <small>{example.context}</small>
              </div>
            ))}
          </div>
        </article>
      ))}
      {!results.length && query && <p className="muted-text">没有找到匹配的例句。</p>}
      {message && <p className="error-message">{message}</p>}
    </div>
  );
}
