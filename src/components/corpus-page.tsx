"use client";

import Link from "next/link";
import { CorpusSearchPanel } from "@/components/corpus-search-panel";

export default function CorpusPage() {
  return (
    <main className="page-shell">
      <div className="workspace-header">
        <div>
          <p className="eyebrow">YOMULAB / CORPUS</p>
          <h1 className="page-title page-title-compact">语料库</h1>
        </div>
        <Link className="button button-secondary" href="/dashboard">返回工作台</Link>
      </div>
      <section className="panel corpus-page-panel">
        <CorpusSearchPanel showAdd={false} />
      </section>
    </main>
  );
}
