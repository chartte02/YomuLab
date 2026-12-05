"use client";

export type VocabularyCardEntry = {
  id: string;
  expression: string;
  reading: string | null;
  meaning: string | null;
  partOfSpeech: string | null;
  exampleSentence: string | null;
  exampleTranslation: string | null;
  commonUsage: string | null;
  pitchAccent: string | null;
  audioUrl: string | null;
  note: string | null;
  status: string;
};

const statusLabels: Record<string, string> = {
  new: "新词",
  learning: "学习中",
  mastered: "已掌握",
};

export function VocabularyCard({
  entry,
  onSpeak,
  onEdit,
  onDelete,
}: {
  entry: VocabularyCardEntry;
  onSpeak: (entry: VocabularyCardEntry) => void;
  onEdit: (entry: VocabularyCardEntry) => void;
  onDelete: (entry: VocabularyCardEntry) => void;
}) {
  return (
    <article className="vocabulary-card">
      <div className="vocabulary-card-topline">
        <span className="card-index">WORD / {entry.id.slice(-4)}</span>
        <span className={`status-badge status-${entry.status}`}>
          {statusLabels[entry.status] ?? entry.status}
        </span>
      </div>
      <div className="vocabulary-card-heading">
        <div>
          <h2>{entry.expression}</h2>
          <p className="reading-line">{entry.reading ?? "暂无读音"}</p>
        </div>
        <button
          className="audio-button"
          type="button"
          aria-label={`播放${entry.expression}发音`}
          onClick={() => onSpeak(entry)}
        >
          <span aria-hidden="true">◉</span>
        </button>
      </div>
      <div className="vocabulary-card-meaning">
        <span className="part-of-speech">{entry.partOfSpeech ?? "未标注词性"}</span>
        <strong>{entry.meaning ?? "暂无释义"}</strong>
      </div>
      <div className="vocabulary-card-details">
        {entry.commonUsage && (
          <div>
            <span className="detail-label">常见用法</span>
            <p>{entry.commonUsage}</p>
          </div>
        )}
        {entry.pitchAccent && (
          <div>
            <span className="detail-label">发音类型</span>
            <p>{entry.pitchAccent}</p>
          </div>
        )}
        {entry.exampleSentence && (
          <div className="example-block">
            <span className="detail-label">例句</span>
            <p>{entry.exampleSentence}</p>
            {entry.exampleTranslation && <small>{entry.exampleTranslation}</small>}
          </div>
        )}
        {entry.note && (
          <div>
            <span className="detail-label">我的备注</span>
            <p>{entry.note}</p>
          </div>
        )}
      </div>
      <div className="vocabulary-card-actions">
        <button className="text-button" type="button" onClick={() => onEdit(entry)}>
          编辑
        </button>
        <button className="text-button danger-button" type="button" onClick={() => onDelete(entry)}>
          删除
        </button>
      </div>
    </article>
  );
}
