"use client";

import { useState } from "react";

export type ReviewSettingsFormValue = {
  dailyNewLimit: number;
  dailyReviewLimit: number;
  desiredRetention: number;
  maximumInterval: number;
  learningSteps: string[];
  relearningSteps: string[];
};

export function ReviewSettingsForm({
  settings,
  onSave,
  saving = false,
}: {
  settings: ReviewSettingsFormValue;
  onSave: (settings: ReviewSettingsFormValue) => void;
  saving?: boolean;
}) {
  const [value, setValue] = useState(settings);
  const updateNumber = (key: keyof ReviewSettingsFormValue, next: string) => {
    setValue((current) => ({ ...current, [key]: Number(next) }));
  };

  return (
    <form
      className="settings-form"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(value);
      }}
    >
      <div className="settings-form-grid">
        <label>
          每日新词数
          <input
            type="number"
            min="0"
            max="1000"
            value={value.dailyNewLimit}
            onChange={(event) => updateNumber("dailyNewLimit", event.target.value)}
          />
        </label>
        <label>
          每日复习数
          <input
            type="number"
            min="0"
            max="5000"
            value={value.dailyReviewLimit}
            onChange={(event) => updateNumber("dailyReviewLimit", event.target.value)}
          />
        </label>
        <label>
          目标记忆率
          <input
            type="number"
            min="0.7"
            max="1"
            step="0.01"
            value={value.desiredRetention}
            onChange={(event) => updateNumber("desiredRetention", event.target.value)}
          />
        </label>
        <label>
          最大间隔（天）
          <input
            type="number"
            min="1"
            max="36500"
            value={value.maximumInterval}
            onChange={(event) => updateNumber("maximumInterval", event.target.value)}
          />
        </label>
        <label>
          学习步骤
          <input
            aria-label="学习步骤"
            value={value.learningSteps.join(",")}
            placeholder="1m,10m"
            onChange={(event) => setValue((current) => ({
              ...current,
              learningSteps: event.target.value.split(",").map((step) => step.trim()).filter(Boolean),
            }))}
          />
          <small>用逗号分隔，例如 1m,10m,1d</small>
        </label>
        <label>
          重新学习步骤
          <input
            aria-label="重新学习步骤"
            value={value.relearningSteps.join(",")}
            placeholder="10m"
            onChange={(event) => setValue((current) => ({
              ...current,
              relearningSteps: event.target.value.split(",").map((step) => step.trim()).filter(Boolean),
            }))}
          />
          <small>忘记后重新进入学习阶段的间隔</small>
        </label>
      </div>
      <button className="button button-primary" type="submit" disabled={saving}>
        {saving ? "保存中..." : "保存复习设置"}
      </button>
    </form>
  );
}
