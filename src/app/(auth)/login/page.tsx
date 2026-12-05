import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export default function LoginPage() {
  return (
    <main className="page-shell">
      <section className="panel narrow-panel">
        <p className="eyebrow">YOMULAB / LOGIN</p>
        <h1 className="page-title">欢迎回来。</h1>
        <AuthForm mode="login" />
        <p className="muted-text">还没有账号？ <Link href="/register">注册一个</Link></p>
      </section>
    </main>
  );
}
