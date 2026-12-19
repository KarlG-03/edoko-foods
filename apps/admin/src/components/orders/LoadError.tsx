import { Button } from '@repo/ui';

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="space-y-4 rounded-xl border border-border bg-card px-4 py-10 text-center" role="alert">
      <p>Your orders could not be loaded. Check your connection and try again.</p>
      <Button variant="outline" className="h-11 px-4" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
