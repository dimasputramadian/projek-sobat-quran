import { Badge } from "@/components/ui/badge";
import Link from "next/link";

interface AdminShellHeaderProps {
  admin: {
    user: { full_name: string | null; username: string | null };
    role: string;
  };
}

export default function AdminShellHeader({ admin }: AdminShellHeaderProps) {
  const { full_name, username } = admin.user;

  return (
    <header className="border-b border-border px-4 py-3 bg-background/80 backdrop-blur-sm dark:bg-dark-dark/80">
      <div className="flex items-center justify-between max-w-7xl mx-auto">

        <div className="flex items-center gap-3">
          <Badge variant="secondary">Admin</Badge>
          <span className="text-emerald-600 font-medium">{full_name || username}</span>
        </div>

        <Link
          href="/dashboard"
          className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted/50 dark:hover:bg-dark-muted/50 transition-colors"
        >
          <svg
            className="h-4 w-4 mr-1"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <use href="#ArrowLeft" />
          </svg>
          Kembali ke Aplikasi
        </Link>
      </div>
    </header>
  );
}