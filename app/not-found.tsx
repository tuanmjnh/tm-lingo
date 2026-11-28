import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[var(--app-bg)] px-6 py-12">
      <div className="glass max-w-md w-full rounded-3xl p-8 text-center">
        <p className="text-sm font-semibold uppercase tracking-wider text-accent">
          404
        </p>
        <h1 className="mt-2 text-2xl font-bold text-strong">
          Không tìm thấy trang
        </h1>
        <p className="mt-3 text-sm text-muted">
          Đường dẫn bạn truy cập không tồn tại hoặc đã được thay đổi.
        </p>
        <Link
          href="/"
          className="btn-accent mt-6 inline-flex items-center justify-center rounded-[10px] px-5 py-2.5 text-sm font-medium transition-colors"
        >
          Về trang chủ TM-Lingo
        </Link>
      </div>
    </main>
  );
}
