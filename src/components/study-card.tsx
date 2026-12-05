"use client";

import { useState } from "react";
import type { VocabularyCardEntry } from "@/components/vocabulary-card";

export type StudyRating = "again" | "hard" | "good" | "easy";

export function StudyCard({
  entry,
  onRate,
  onSpeak,
}: {
  entry: VocabularyCardEntry;
  onRate: (rating: StudyRating) => void;
  onSpeak: (entry: VocabularyCardEntry) => void;
}) {
  const [revealed, setRevealed] = useState(false);

  return (
    <article className={`study-card ${revealed ? "is-revealed" : ""}`}>
      <div className="study-card-kicker">当前词汇</div>
      <div className="study-prompt">
        <span className="study-prompt-expression" title={entry.expression}>{entry.expression}</span>
        <button
          className="audio-button"
          type="button"
          aria-label={`播放${entry.expression}发音`}
          onClick={() => onSpeak(entry)}
        >
          <span aria-hidden="true">◉</span>
        </button>
      </div>
      {!revealed ? (
        <button className="button button-primary reveal-button" type="button" onClick={() => setRevealed(true)}>
          显示答案
        </button>
      ) : (
        <>
          <div className="study-answer">
            <p className="study-reading">{entry.reading ?? "暂无读音"}</p>
            <p className="study-meaning">{entry.meaning ?? "暂无释义"}</p>
            <div className="study-answer-grid">
              {entry.partOfSpeech && <div><span>词性</span><strong>{entry.partOfSpeech}</strong></div>}
              {entry.pitchAccent && <div><span>发音类型</span><strong>{entry.pitchAccent}</strong></div>}
              {entry.commonUsage && <div><span>常见用法</span><strong>{entry.commonUsage}</strong></div>}
            </div>
            {entry.exampleSentence && (
              <div className="study-example">
                <span>例句</span>
                <strong>{entry.exampleSentence}</strong>
                {entry.exampleTranslation && <small>{entry.exampleTranslation}</small>}
              </div>
            )}
            {entry.note && (
              <div className="study-note">
                <span>导入信息 / 我的备注</span>
                <p>{entry.note}</p>
              </div>
            )}
          </div>
          <div className="study-rating-row" aria-label="复习等级">
            <button type="button" onClick={() => onRate("again")}>重来</button>
            <button type="button" onClick={() => onRate("hard")}>困难</button>
            <button type="button" onClick={() => onRate("good")}>良好</button>
            <button type="button" onClick={() => onRate("easy")}>简单</button>
          </div>
        </>
      )}
    </article>
  );
}
