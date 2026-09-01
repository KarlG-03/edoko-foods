import { Button } from '@repo/ui';
import { CheckCircle2, PhoneCall, UtensilsCrossed } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { BRAND, STEPS } from '@/config';

export function OrderSuccessPage() {
  const [params] = useSearchParams();
  const orderId = params.get('id');
  const ref = orderId ? orderId.slice(0, 8).toUpperCase() : null;

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-16 text-center sm:px-6 sm:py-20">
      <span className="grid h-20 w-20 place-items-center rounded-full bg-success/12 text-success animate-fade-in">
        <CheckCircle2 className="h-10 w-10" />
      </span>
      <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
        Order received!
      </h1>
      <p className="mt-2 max-w-md text-muted-foreground">
        Thank you for choosing {BRAND.name}. We've got your request and our team will review the
        details and call you to confirm.
      </p>

      {ref && (
        <div className="mt-7 w-full rounded-2xl border border-border bg-card p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Your reference
          </p>
          <p className="mt-1 font-display text-2xl font-bold tracking-wide text-primary">#{ref}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Keep this handy when we get in touch about your event.
          </p>
        </div>
      )}

      {/* What happens next */}
      <div className="mt-8 w-full rounded-2xl border border-border bg-secondary p-5 text-left">
        <h2 className="flex items-center gap-2 font-semibold">
          <PhoneCall className="h-4 w-4 text-primary" /> What happens next
        </h2>
        <ol className="mt-3 space-y-2">
          {STEPS.slice(2).map((s, i) => (
            <li key={s.title} className="flex gap-3 text-sm">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {i + 1}
              </span>
              <span>
                <span className="font-medium">{s.title}.</span>{' '}
                <span className="text-muted-foreground">{s.text}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild size="xl">
          <Link to="/">Back to home</Link>
        </Button>
        <Button asChild variant="outline" size="xl">
          <Link to="/menu">
            <UtensilsCrossed className="h-5 w-5" /> Browse menu
          </Link>
        </Button>
      </div>
    </section>
  );
}

export default OrderSuccessPage;
