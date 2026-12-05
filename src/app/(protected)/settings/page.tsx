"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ReviewSettingsForm,
  type ReviewSettingsFormValue,
} from "@/components/review-settings-form";
import { ProfileForm, type ProfileFormValue } from "@/components/profile-form";

type ListSummary = { id: string; name: string; _count: { entries: number } };

const defaultSettings: ReviewSettingsFormValue = {
  dailyNewLimit: 20,
  dailyReviewLimit: 200,
  desiredRetention: 0.9,
  maximumInterval: 36500,
  learningSteps: ["1m", "10m"],
  relearningSteps: ["10m"],
};

export default function SettingsPage() {
  const router = useRouter();
  const [lists, setLists] = useState<ListSummary[]>([]);
  const [listId, setListId] = useState("");
  const [settings, setSettings] = useState<ReviewSettingsFormValue>(defaultSettings);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<ProfileFormValue | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    void fetch("/api/profile").then(async (response) => {
      if (response.ok) {
        const data = await response.json() as { profile: ProfileFormValue & { avatar: { id: string } } };
        setProfile({
          ...data.profile,
          avatar: data.profile.avatar.id,
        });
      }
    });
  }, []);

  useEffect(() => {
    void fetch("/api/lists").then(async (response) => {
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      const data = await response.json() as { lists: ListSummary[] };
      setLists(data.lists);
      if (data.lists[0]) setListId((current) => current || data.lists[0].id);
    });
  }, [router]);

  useEffect(() => {
    if (!listId) return;
    void fetch(`/api/review?listId=${listId}`).then(async (response) => {
      if (!response.ok) return;
      const data = await response.json();
      setSettings(data.settings);
      setMessage("");
    });
  }, [listId]);

  async function save(nextSettings: ReviewSettingsFormValue) {
    setSaving(true);
    const response = await fetch("/api/review/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listId, ...nextSettings }),
    });
    const data = await response.json();
    setSaving(false);
    setMessage(response.ok ? "复习设置已保存" : (data.error ?? "复习设置保存失败"));
    if (response.ok) setSettings(data.settings);
  }

  async function saveProfile(nextProfile: ProfileFormValue) {
    setProfileSaving(true);
    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nextProfile),
    });
    const data = await response.json() as { profile?: ProfileFormValue & { avatar: { id: string } }; error?: string };
    setProfileSaving(false);
    setMessage(response.ok ? "个人资料已保存" : (data.error ?? "个人资料保存失败"));
    if (response.ok && data.profile) {
      setProfile({
        ...data.profile,
        avatar: data.profile.avatar.id,
      });
      router.refresh();
    }
  }

  return (
    <main className="page-shell">
      <div className="workspace-header">
        <div>
          <p className="eyebrow">PERSONAL CENTER / REVIEW SETTINGS</p>
          <h1 className="page-title page-title-compact">个人中心</h1>
          <p className="muted-text">为不同词表设置每日学习量和 FSRS 复习策略。</p>
        </div>
        <Link className="button button-secondary" href="/study">回到学习模式</Link>
      </div>

      <section className="panel settings-panel">
        {profile && (
          <>
            <div className="settings-section-heading profile-section-heading">
              <div>
                <p className="eyebrow">PROFILE</p>
                <h2>个人资料</h2>
              </div>
              <span className="muted-text">头像、显示名称和学习简介</span>
            </div>
            <ProfileForm profile={profile} onSave={(next) => void saveProfile(next)} saving={profileSaving} />
          </>
        )}
        <label className="settings-list-select">
          设置作用于词表
          <select value={listId} onChange={(event) => setListId(event.target.value)}>
            {!lists.length && <option value="">暂无词表</option>}
            {lists.map((list) => <option key={list.id} value={list.id}>{list.name} · {list._count.entries} 词</option>)}
          </select>
        </label>
        {listId ? (
          <>
            <div className="settings-section-heading">
              <div>
                <p className="eyebrow">SCHEDULER</p>
                <h2>复习策略</h2>
              </div>
              <span className="muted-text">参考 Anki 的每日额度与学习步骤设置</span>
            </div>
            <ReviewSettingsForm key={listId} settings={settings} onSave={(next) => void save(next)} saving={saving} />
            {message && <p className="settings-message">{message}</p>}
          </>
        ) : (
          <div className="empty-state"><strong>还没有词表</strong><span>先在工作台创建词表，再设置复习策略。</span></div>
        )}
      </section>
    </main>
  );
}
