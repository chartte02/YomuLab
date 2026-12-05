"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { VocabularyTable } from "@/components/vocabulary-table";
import type { VocabularyCardEntry } from "@/components/vocabulary-card";

type List = { id: string; name: string; description: string | null; entries: VocabularyCardEntry[] };

export default function ListPage({ params }: { params: Promise<{ id: string }> }) {
  const [list, setList] = useState<List | null>(null);
  const [listId, setListId] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editingEntry, setEditingEntry] = useState<VocabularyCardEntry | null>(null);
  const [editNote, setEditNote] = useState("");
  const [editStatus, setEditStatus] = useState("new");
  const [importMessage, setImportMessage] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    void params.then(({ id }) => {
      setListId(id);
      void fetch(`/api/lists/${id}`).then(async (response) => {
        if (response.ok) setList((await response.json()).list);
      });
    });
  }, [params]);

  const filteredEntries = useMemo(() => {
    if (!list) return [];
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return list.entries.filter((entry) => {
      const matchesStatus = statusFilter === "all" || entry.status === statusFilter;
      const searchable = [entry.expression, entry.reading, entry.meaning, entry.commonUsage]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase();
      return matchesStatus && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [list, query, statusFilter]);

  function beginEdit(entry: VocabularyCardEntry) {
    setEditingEntry(entry);
    setEditNote(entry.note ?? "");
    setEditStatus(entry.status);
  }

  async function saveEdit() {
    if (!editingEntry) return;
    const response = await fetch(`/api/entries/${editingEntry.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note: editNote, status: editStatus }),
    });
    if (!response.ok) {
      setMessage((await response.json()).error ?? "保存失败");
      return;
    }
    setList((current) => current && {
      ...current,
      entries: current.entries.map((entry) => entry.id === editingEntry.id
        ? { ...entry, note: editNote, status: editStatus }
        : entry),
    });
    setEditingEntry(null);
    setMessage("词条已更新");
  }

  async function remove(entry: VocabularyCardEntry) {
    if (!window.confirm(`确定删除「${entry.expression}」吗？`)) return;
    const response = await fetch(`/api/entries/${entry.id}`, { method: "DELETE" });
    if (!response.ok) {
      setMessage("删除失败");
      return;
    }
    setList((current) => current && {
      ...current,
      entries: current.entries.filter((item) => item.id !== entry.id),
    });
    setMessage(`${entry.expression} 已删除`);
  }

  async function importFile(file: File) {
    setImportMessage("正在导入...");
    const form = new FormData();
    form.set("listId", listId);
    form.set("file", file);
    const response = await fetch("/api/import", { method: "POST", body: form });
    const data = await response.json();
    if (!response.ok) {
      setImportMessage(data.error ?? "导入失败");
      return;
    }
    setImportMessage(`导入完成：成功 ${data.job.successCount} 条，失败 ${data.job.errorCount} 条`);
    const refreshed = await fetch(`/api/lists/${listId}`);
    if (refreshed.ok) setList((await refreshed.json()).list);
  }

  if (!list) return <main className="page-shell"><p>加载中...</p></main>;

  return (
    <main className="page-shell">
      <Link href="/dashboard" className="back-link">← 返回工作台</Link>
      <div className="workspace-header">
        <div>
          <p className="eyebrow">VOCABULARY / LIST VIEW</p>
          <h1 className="page-title page-title-compact">{list.name}</h1>
          <p className="muted-text">{list.entries.length} 个词条 · 适合快速查找、编辑和删除</p>
        </div>
        <div className="header-actions">
          <Link className="button button-primary" href={`/study?listId=${listId}`}>进入学习模式</Link>
          <a className="button button-secondary" href={`/api/export?listId=${listId}`}>导出 Anki TSV</a>
        </div>
      </div>

      <section className="panel list-tools">
        <div className="list-filter-row">
          <label className="search-field">
            <span>搜索词条</span>
            <input value={query} placeholder="日语、读音、释义或用法" onChange={(event) => setQuery(event.target.value)} />
          </label>
          <label className="filter-field">
            <span>状态</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">全部</option>
              <option value="new">新词</option>
              <option value="learning">学习中</option>
              <option value="mastered">已掌握</option>
            </select>
          </label>
          <label className="file-picker">
            导入 Anki / CSV / TSV
            <input type="file" accept=".apkg,.csv,.tsv,.txt,application/zip,text/csv,text/tab-separated-values" onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void importFile(file);
            }} />
          </label>
        </div>
        <p className="muted-text">{importMessage || message || "支持 Anki .apkg、CSV 和 TSV；列表只展示核心字段，导入的标签和未识别字段会保存在备注中。"}</p>
      </section>

      {filteredEntries.length ? (
        <section className="panel vocabulary-table-panel">
          <VocabularyTable entries={filteredEntries} onEdit={beginEdit} onDelete={(entry) => void remove(entry)} />
        </section>
      ) : (
        <div className="empty-state"><strong>没有匹配的词条</strong><span>可以调整搜索条件，或导入一个 TSV 词表。</span></div>
      )}

      {editingEntry && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setEditingEntry(null);
        }}>
          <section className="panel edit-dialog" role="dialog" aria-modal="true" aria-labelledby="edit-entry-title">
            <p className="eyebrow">EDIT ENTRY</p>
            <h2 id="edit-entry-title">{editingEntry.expression}</h2>
            <label>状态
              <select value={editStatus} onChange={(event) => setEditStatus(event.target.value)}>
                <option value="new">新词</option>
                <option value="learning">学习中</option>
                <option value="mastered">已掌握</option>
              </select>
            </label>
            <label>个人备注
              <input value={editNote} onChange={(event) => setEditNote(event.target.value)} placeholder="例如：和另一个词容易混淆" />
            </label>
            <div className="dialog-actions">
              <button className="button button-secondary" type="button" onClick={() => setEditingEntry(null)}>取消</button>
              <button className="button button-primary" type="button" onClick={() => void saveEdit()}>保存编辑</button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
