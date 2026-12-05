import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export default function RegisterPage() {
  return (
    <main className="page-shell">
      <section className="panel narrow-panel">
        <p className="eyebrow">YOMULAB / REGISTER</p>
        <h1 className="page-title">建立你的词库。</h1>
        <AuthForm mode="register" />
        <p className="muted-text">已有账号？ <Link href="/login">返回登录</Link></p>
      </section>
    </main>
  );
}
