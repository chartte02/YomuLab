import Link from "next/link";

export default function HomePage() {
  return (
    <main className="landing-shell">
      <section className="hero-card">
        <p className="eyebrow">YOMULAB / JAPANESE VOCABULARY WORKSPACE</p>
        <h1>把查词、整理和 Anki 复习放在一个地方。</h1>
        <p className="hero-copy">
          先从个人词表开始，再逐步接入阅读材料、字幕和语料库。
        </p>
        <div className="hero-actions">
          <Link className="button button-primary" href="/register">
            创建账号
          </Link>
          <Link className="button button-secondary" href="/login">
            登录
          </Link>
        </div>
      </section>
    </main>
  );
}
