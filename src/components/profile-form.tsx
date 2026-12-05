"use client";

import { useState } from "react";
import { avatarOptions } from "@/lib/profile";

export type ProfileFormValue = {
  username: string;
  displayName: string;
  bio: string;
  avatar: string;
};

export function ProfileForm({
  profile,
  onSave,
  saving = false,
}: {
  profile: ProfileFormValue;
  onSave: (profile: ProfileFormValue) => void;
  saving?: boolean;
}) {
  const [value, setValue] = useState(profile);

  return (
    <form
      className="profile-form"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(value);
      }}
    >
      <div className="profile-avatar-picker">
        <div>
          <p className="detail-label">头像</p>
          <p className="muted-text">选择一个 YomuLab 内置头像。</p>
        </div>
        <div className="avatar-options" role="group" aria-label="选择头像">
          {avatarOptions.map((option) => (
            <button
              className={`avatar-option ${value.avatar === option.id ? "is-selected" : ""}`}
              type="button"
              aria-label={`选择头像${option.label}`}
              aria-pressed={value.avatar === option.id}
              key={option.id}
              onClick={() => setValue((current) => ({ ...current, avatar: option.id }))}
            >
              <span aria-hidden="true">{option.symbol}</span>
              <small>{option.label}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="settings-form-grid">
        <label>
          用户名
          <input value={profile.username} readOnly />
        </label>
        <label>
          显示名称
          <input
            value={value.displayName}
            maxLength={32}
            onChange={(event) => setValue((current) => ({ ...current, displayName: event.target.value }))}
            required
          />
        </label>
      </div>
      <label>
        个人简介
        <textarea
          value={value.bio}
          maxLength={160}
          rows={3}
          onChange={(event) => setValue((current) => ({ ...current, bio: event.target.value }))}
          placeholder="介绍一下你的学习目标"
        />
      </label>
      <button className="button button-primary" type="submit" disabled={saving}>
        {saving ? "保存中..." : "保存个人资料"}
      </button>
    </form>
  );
}
