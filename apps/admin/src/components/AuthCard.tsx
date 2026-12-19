import type { ReactNode } from 'react';
import { LogoMark } from '@repo/ui';

/** Centered card used by the sign-in screens. */
export function AuthCard({ description, children }: { description: string; children: ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas-gradient p-4">
      <div className="w-full max-w-sm space-y-6 rounded-2xl border border-border bg-card p-8 shadow-card">
        <div className="flex flex-col items-center gap-2 text-center">
          <LogoMark className="size-12" />
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight">Edoko Foods</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        {children}
      </div>
    </main>
  );
}
