"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type List = {
  id: string;
  name: string;
  description: string | null;
  _count: { entries: number };
};

export default function VocabularyListsPage() {
  const router = useRouter();
  const [lists, setLists] = useState<List[]>([]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/lists", { signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401) {
          router.replace("/login");
          return;
        }
        if (!response.ok) {
          setMessage("词表加载失败，请刷新重试");
          return;
        }
        setLists((await response.json()).lists);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [router]);

  async function createList(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    const response = await fetch("/api/lists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!response.ok) {
      setMessage((await response.json()).error ?? "词表创建失败");
      return;
    }
    const data = await response.json();
    setLists((current) => [...current, { ...data.list, _count: { entries: 0 } }]);
    setName("");
    setMessage("词表已创建");
  }

  return (
    <main className="page-shell">
      <div className="workspace-header">
        <div>
          <p className="eyebrow">YOMULAB / VOCABULARY LISTS</p>
          <h1 className="page-title page-title-compact">我的词表</h1>
        </div>
        <Link className="button button-secondary" href="/dashboard">返回工作台</Link>
      </div>
      <section className="panel lists-page-panel">
        <h2>管理个人词汇</h2>
        <p className="muted-text">选择一个词表进入编辑、导入 Anki 或学习模式。</p>
        <form className="inline-form" onSubmit={createList}>
          <input
            aria-label="新词表名称"
            placeholder="新词表名称"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
          <button className="button button-primary">新建词表</button>
        </form>
        <div className="lists-page-grid">
          {lists.map((list) => (
            <Link className="list-card" href={`/lists/${list.id}`} key={list.id}>
              <strong>{list.name}</strong>
              <span>{list.description || "个人日语词汇集合"}</span>
              <small>{list._count.entries} 词 · 点击管理</small>
            </Link>
          ))}
        </div>
        {!lists.length && <p className="muted-text">还没有词表，可以先创建一个。</p>}
        {message && <p className="muted-text" role="status">{message}</p>}
      </section>
    </main>
  );
}
