import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center text-foreground">
      <div className="max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-bold uppercase tracking-wider text-amber-600">404</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Page Not Found</h1>
        <p className="text-sm text-slate-600">
          The seller portal page you requested does not exist or has been moved.
        </p>
        <div className="pt-2">
          <Button
            asChild
            className="rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 font-bold text-slate-950 hover:brightness-105"
          >
            <Link href="/seller/dashboard">Go to Dashboard</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
