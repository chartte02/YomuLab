"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getAvatarOption } from "@/lib/profile";

const coreLinks = [
  { href: "/dashboard", label: "工作台", note: "查询与快速添加" },
  { href: "/lists", label: "我的词表", note: "管理个人词汇" },
  { href: "/study", label: "学习模式", note: "FSRS 卡片复习" },
];

const extensionLinks = [
  { label: "阅读材料", note: "EPUB / TXT / SRT / 网页", href: "/dashboard" },
  { label: "语料库", note: "多语境例句搜索", href: "/corpus", planned: false },
  { label: "复习中心", note: "SRS 与学习统计", href: "/review", planned: false },
];

export function AppShell({
  username,
  displayName,
  avatar,
  role,
  children,
}: {
  username: string;
  displayName?: string;
  avatar?: string;
  role: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const avatarOption = getAvatarOption(avatar ?? "torii");

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <Link className="brand-lockup" href="/dashboard">
          <span className="brand-mark">読</span>
          <span><strong>YomuLab</strong><small>Japanese study desk</small></span>
        </Link>

        <nav className="sidebar-nav" aria-label="主导航">
          <p className="nav-label">核心功能</p>
          {coreLinks.map((item, index) => (
            <Link
              className={`nav-item ${((item.label === "学习模式" && pathname.startsWith("/study")) || (item.label === "工作台" && pathname === "/dashboard") || (item.label === "我的词表" && pathname.startsWith("/lists"))) ? "active" : ""}`}
              href={item.href}
              key={`${item.label}-${index}`}
            >
              <span>{item.label}</span><small>{item.note}</small>
            </Link>
          ))}

          <p className="nav-label extension-label">扩展模块</p>
          {extensionLinks.map((item) => (
            <Link className={`nav-item nav-item-extension ${pathname.startsWith(item.href) ? "active" : ""}`} href={item.href} key={item.label}>
              <span>{item.label}{item.planned !== false && <em>规划中</em>}</span><small>{item.note}</small>
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <Link className="user-chip user-chip-link" href="/settings">
            <span className="avatar" title={avatarOption.label}>{avatarOption.symbol}</span>
            <span><strong>{displayName ?? username}</strong><small>@{username} · {role === "admin" ? "管理员" : "学习者"}</small></span>
          </Link>
          <Link className="profile-link" href="/settings">个人中心 / 复习设置</Link>
          <button className="logout-button" onClick={() => void logout()}>退出登录</button>
        </div>
      </aside>
      <main className="app-main">{children}</main>
    </div>
  );
}
