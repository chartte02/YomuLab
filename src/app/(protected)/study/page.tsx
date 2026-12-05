"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { StudyCard, type StudyRating } from "@/components/study-card";
import type { VocabularyCardEntry } from "@/components/vocabulary-card";

type ListSummary = { id: string; name: string; _count: { entries: number } };
type ReviewSettings = {
  dailyNewLimit: number;
  dailyReviewLimit: number;
  desiredRetention: number;
  maximumInterval: number;
  learningSteps: string[];
  relearningSteps: string[];
};
type ReviewQueue = {
  card: { entry: VocabularyCardEntry; reviewState: { state: string; dueAt: string; suspended: boolean } } | null;
  counts: {
    reviewedNew: number;
    reviewedDue: number;
    availableNew: number;
    availableDue: number;
    remainingNew: number;
    remainingDue: number;
    newProgress: number;
    dueProgress: number;
    isComplete: boolean;
  };
  settings: ReviewSettings;
};

export default function StudyPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [lists, setLists] = useState<ListSummary[]>([]);
  const [listId, setListId] = useState(searchParams.get("listId") ?? "");
  const [reviewQueue, setReviewQueue] = useState<ReviewQueue | null>(null);
  const [message, setMessage] = useState("");
  const [ankiMessage, setAnkiMessage] = useState("");

  const loadQueue = useCallback(async (selectedListId: string) => {
    const response = await fetch(`/api/review?listId=${selectedListId}`);
    if (!response.ok) {
      setMessage("无法加载复习队列");
      return;
    }
    setReviewQueue(await response.json() as ReviewQueue);
  }, []);

  useEffect(() => {
    void fetch("/api/lists").then(async (response) => {
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      const data = await response.json() as { lists: ListSummary[] };
      setLists(data.lists);
      const initialListId = listId || data.lists[0]?.id || "";
      if (!listId && initialListId) setListId(initialListId);
      if (initialListId) void loadQueue(initialListId);
    });
  }, [listId, loadQueue, router]);

  function selectList(nextListId: string) {
    setListId(nextListId);
    setReviewQueue(null);
    setMessage("");
    router.replace(`/study?listId=${nextListId}`);
  }

  function speak(entry: VocabularyCardEntry) {
    if (entry.audioUrl) {
      void new Audio(entry.audioUrl).play().catch(() => undefined);
      return;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(entry.expression);
      utterance.lang = "ja-JP";
      window.speechSynthesis.speak(utterance);
    }
  }

  async function rate(entry: VocabularyCardEntry, rating: StudyRating) {
    const response = await fetch("/api/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listId, entryId: entry.id, rating }),
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error ?? "保存复习结果失败");
      return;
    }
    const nextDue = new Date(data.review.state.dueAt);
    setMessage(`${entry.expression} 已记录，下一次：${nextDue.getTime() <= Date.now() ? "现在" : nextDue.toLocaleString()}`);
    await loadQueue(listId);
  }

  async function controlReview(action: "suspend" | "reset") {
    const entry = reviewQueue?.card?.entry;
    if (!entry) return;
    const response = await fetch("/api/review/control", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entryId: entry.id, action }),
    });
    const data = await response.json();
    setMessage(response.ok
      ? (action === "suspend" ? "已暂停这张卡片" : "已重置为新卡")
      : (data.error ?? "操作失败"));
    if (response.ok) await loadQueue(listId);
  }

  async function sendToAnki() {
    const entry = reviewQueue?.card?.entry;
    if (!entry) return;
    const response = await fetch("/api/integrations/anki/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entryId: entry.id, deckName: lists.find((list) => list.id === listId)?.name ?? "YomuLab", modelName: "Basic" }),
    });
    const data = await response.json();
    setAnkiMessage(response.ok ? data.message : (data.error ?? "发送失败"));
  }

  const selectedList = lists.find((list) => list.id === listId);
  const studyEntry = reviewQueue?.card?.entry;

  return (
    <main className="page-shell study-page-shell">
      <div className="workspace-header">
        <div>
          <p className="eyebrow">STUDY MODE / FSRS REVIEW</p>
          <h1 className="page-title page-title-compact study-page-title">学习模式</h1>
          <p className="muted-text">选择一个个人词表，按记忆状态安排今天的复习。</p>
        </div>
        <Link className="button button-secondary" href="/settings">打开复习设置</Link>
      </div>

      <section className="panel study-selector">
        <label>
          当前学习词表
          <select value={listId} onChange={(event) => selectList(event.target.value)}>
            {!lists.length && <option value="">暂无词表</option>}
            {lists.map((list) => <option value={list.id} key={list.id}>{list.name} · {list._count.entries} 词</option>)}
          </select>
        </label>
        {selectedList && <Link className="text-button" href={`/lists/${selectedList.id}`}>查看词表列表</Link>}
      </section>

      {reviewQueue && (
        <section className="study-workspace">
          <div className="study-progress">
            <span>
              今日计划：新词 {reviewQueue.counts.reviewedNew}/{reviewQueue.settings.dailyNewLimit}
              · 复习 {reviewQueue.counts.reviewedDue}/{reviewQueue.settings.dailyReviewLimit}
            </span>
            <span>{message || (reviewQueue.counts.isComplete
              ? "今日计划已完成。可以继续自由学习，或明天再来。"
              : `剩余新词 ${reviewQueue.counts.remainingNew} · 剩余复习 ${reviewQueue.counts.remainingDue}`)}</span>
          </div>
          {studyEntry ? (
            <>
              <StudyCard
                entry={studyEntry}
                onRate={(rating) => void rate(studyEntry, rating)}
                onSpeak={speak}
                key={`${studyEntry.id}-${reviewQueue.card?.reviewState.dueAt}`}
              />
              <div className="study-secondary-actions">
                <button className="text-button" type="button" onClick={() => void controlReview("suspend")}>暂停这张卡</button>
                <button className="text-button" type="button" onClick={() => void controlReview("reset")}>重置为新卡</button>
                <button className="text-button" type="button" onClick={() => void sendToAnki()}>发送到 Anki</button>
              </div>
              {ankiMessage && <p className="muted-text anki-message">{ankiMessage}</p>}
            </>
          ) : (
            <div className="empty-state"><strong>当前没有可学习卡片</strong><span>可以导入更多词条，或调整个人中心中的每日上限。</span></div>
          )}
        </section>
      )}
    </main>
  );
}
