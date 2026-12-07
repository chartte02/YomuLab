"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ReviewSummary } from "@/lib/review/summary";

function formatReviewDate(value: string) {
  return new Date(value).toLocaleString("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ProgressBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="review-progress">
      <div className="review-progress-heading">
        <span>{label}</span>
        <strong>{value}%</strong>
      </div>
      <div
        className="review-progress-track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
      >
        <div className="review-progress-fill" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export default function ReviewCenterPage() {
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    void fetch("/api/review/summary").then(async (response) => {
      if (!response.ok) {
        setMessage("无法加载复习统计");
        return;
      }
      setSummary(await response.json() as ReviewSummary);
    });
  }, []);

  return (
    <main className="page-shell">
      <div className="workspace-header">
        <div>
          <p className="eyebrow">REVIEW CENTER / DAILY PLAN</p>
          <h1 className="page-title page-title-compact">复习中心</h1>
          <p className="muted-text">查看所有词表的今日计划和 FSRS 学习进度。</p>
        </div>
        <Link className="button button-secondary" href="/settings">复习设置</Link>
      </div>

      {message && <p className="error-message">{message}</p>}
      {!summary && !message && <section className="panel review-loading">正在加载复习统计...</section>}
      {summary && (
        <>
          <section className="review-stat-grid">
            <article className="panel review-stat-card">
              <span>今日剩余新词</span>
              <strong>{summary.today.remainingNew}</strong>
              <small>已完成 {summary.today.reviewedNew} / {summary.today.newLimit}</small>
            </article>
            <article className="panel review-stat-card">
              <span>今日剩余复习</span>
              <strong>{summary.today.remainingDue}</strong>
              <small>已完成 {summary.today.reviewedDue} / {summary.today.reviewLimit}</small>
            </article>
            <article className="panel review-stat-card">
              <span>当前可学习</span>
              <strong>{summary.today.availableNew + summary.today.availableDue}</strong>
              <small>新词 {summary.today.availableNew} · 到期 {summary.today.availableDue}</small>
            </article>
            <article className="panel review-stat-card">
              <span>今日状态</span>
              <strong>{summary.today.isComplete ? "已完成" : "进行中"}</strong>
              <small>{summary.lists.length} 个个人词表</small>
            </article>
          </section>

          <section className="panel review-plan-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">TODAY&apos;S PROGRESS</p>
                <h2>今日计划完成度</h2>
              </div>
              <span className="muted-text">
                新词 {summary.today.reviewedNew} / {summary.today.newLimit}
                {" · "}
                复习 {summary.today.reviewedDue} / {summary.today.reviewLimit}
              </span>
            </div>
            <div className="review-progress-grid">
              <ProgressBar label="新词完成度" value={summary.today.newProgress} />
              <ProgressBar label="复习完成度" value={summary.today.reviewProgress} />
            </div>
          </section>

          <section className="panel review-list-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">VOCABULARY LISTS</p>
                <h2>词表进度</h2>
              </div>
              <Link className="text-button" href="/lists">管理词表</Link>
            </div>
            {summary.lists.length ? (
              <div className="review-list-grid">
                {summary.lists.map((list) => (
                  <article className="review-list-card" key={list.id}>
                    <div className="review-list-card-heading">
                      <div>
                        <strong>{list.name}</strong>
                        <span>{list.totalCount} 词 · 今日已复习 {list.reviewedToday}</span>
                      </div>
                      <Link className="text-button" href={`/study?listId=${list.id}`}>开始学习</Link>
                    </div>
                    <div className="review-state-row">
                      <span>新词 <b>{list.newCount}</b></span>
                      <span>到期 <b>{list.dueCount}</b></span>
                      <span>学习中 <b>{list.learningCount}</b></span>
                      <span>已掌握 <b>{list.masteredCount}</b></span>
                    </div>
                    <div className="review-list-progress">
                      <ProgressBar label={`${list.name} 掌握率`} value={list.masteryRate} />
                      <ProgressBar label={`${list.name} 今日完成度`} value={list.todayProgress} />
                    </div>
                    <small>每日新词 {list.dailyNewLimit} · 每日复习 {list.dailyReviewLimit}</small>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state"><strong>还没有词表</strong><span>先创建词表并添加词条，再开始复习。</span></div>
            )}
          </section>

          <section className="panel review-recent-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">RECENT ACTIVITY</p>
                <h2>最近复习</h2>
              </div>
            </div>
            {summary.recent.length ? (
              <div className="review-recent-list">
                {summary.recent.map((review) => (
                  <div className="review-recent-row" key={`${review.entryId}-${review.reviewedAt}`}>
                    <div>
                      <strong>{review.expression}</strong>
                      <span>{review.listName} · {review.rating}</span>
                    </div>
                    <small>{formatReviewDate(review.reviewedAt)}</small>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted-text">今天还没有复习记录。</p>
            )}
          </section>
        </>
      )}
    </main>
  );
}
