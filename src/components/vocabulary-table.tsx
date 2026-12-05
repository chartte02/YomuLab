"use client";

import type { VocabularyCardEntry } from "@/components/vocabulary-card";

const statusLabels: Record<string, string> = {
  new: "新词",
  learning: "学习中",
  mastered: "已掌握",
};

export function VocabularyTable({
  entries,
  onEdit,
  onDelete,
}: {
  entries: VocabularyCardEntry[];
  onEdit: (entry: VocabularyCardEntry) => void;
  onDelete: (entry: VocabularyCardEntry) => void;
}) {
  return (
    <div className="vocabulary-table-wrap">
      <table className="vocabulary-table">
        <thead>
          <tr>
            <th>词汇</th>
            <th>读音</th>
            <th>释义</th>
            <th>状态</th>
            <th className="table-actions-heading">操作</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id}>
              <td>
                <strong className="table-expression">{entry.expression}</strong>
                {entry.pitchAccent && <small>{entry.pitchAccent}</small>}
              </td>
              <td>{entry.reading ?? "—"}</td>
              <td>
                <span className="table-meaning">{entry.meaning ?? "—"}</span>
                {entry.commonUsage && <small>{entry.commonUsage}</small>}
              </td>
              <td>
                <span className={`status-badge status-${entry.status}`}>
                  {statusLabels[entry.status] ?? entry.status}
                </span>
              </td>
              <td>
                <div className="table-actions">
                  <button
                    className="text-button"
                    type="button"
                    aria-label={`编辑${entry.expression}`}
                    onClick={() => onEdit(entry)}
                  >
                    编辑
                  </button>
                  <button
                    className="text-button danger-button"
                    type="button"
                    aria-label={`删除${entry.expression}`}
                    onClick={() => onDelete(entry)}
                  >
                    删除
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
