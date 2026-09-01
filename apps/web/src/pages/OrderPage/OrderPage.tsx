import { Button, Input, Label } from '@repo/ui';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  UserRound,
  Users,
} from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ImagePlaceholder } from '@/components/ImagePlaceholder';
import { requireApiBaseUrl } from '@/lib/api';
import { formatPeso } from '@/lib/format';
import {
  DEFAULT_ORDER_POLICY,
  earliestEventDate,
  fetchOrderPolicy,
  type OrderPolicy,
} from '@/lib/orderPolicy';
import { useCart } from '@/stores/cart';

type Step = 'items' | 'details' | 'contact' | 'review';
const STEPS: Step[] = ['items', 'details', 'contact', 'review'];
const STEP_LABELS: Record<Step, string> = {
  items: 'Dishes',
  details: 'Event',
  contact: 'Contact',
  review: 'Review',
};

export function OrderPage() {
  const navigate = useNavigate();
  const { items, total, setQuantity, remove, clear } = useCart();
  const [step, setStep] = useState<Step>('items');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [guestCount, setGuestCount] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  // Honeypot: visually hidden, so humans leave it empty; the API rejects
  // submissions where a bot auto-filled it.
  const [website, setWebsite] = useState('');

  const [policy, setPolicy] = useState<OrderPolicy>(DEFAULT_ORDER_POLICY);
  useEffect(() => {
    let cancelled = false;
    fetchOrderPolicy().then((p) => {
      if (!cancelled) setPolicy(p);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const minEventDate = earliestEventDate(policy);

  const stepIdx = STEPS.indexOf(step);

  function canAdvance(): boolean {
    switch (step) {
      case 'items':
        return items.length > 0;
      case 'details':
        return (
          !!(eventDate && eventTime && eventLocation && guestCount) &&
          eventDate >= minEventDate &&
          parseInt(guestCount, 10) >= policy.minGuests
        );
      case 'contact':
        return !!(customerName && customerEmail && customerPhone);
      default:
        return true;
    }
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch(`${requireApiBaseUrl()}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          eventDate,
          eventTime,
          eventLocation,
          guestCount: parseInt(guestCount, 10),
          specialRequests: specialRequests || undefined,
          website: website || undefined,
          items: items.map((i) => ({ menuItemId: i.item.id, quantity: i.quantity })),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { message?: string }).message || 'Failed to submit order');
      }
      const order = (await res.json()) as { id: string };
      clear();
      navigate(`/order/success?id=${order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Place your order</h1>
      <p className="mt-1 text-muted-foreground">Build your menu, set the details, and we'll take it from there.</p>

      {/* Stepper */}
      <ol className="mt-7 flex gap-2">
        {STEPS.map((s, i) => {
          const done = i < stepIdx;
          const active = i === stepIdx;
          return (
            <li key={s} className="flex-1">
              <div
                className={
                  'h-1.5 rounded-full transition-colors ' +
                  (i <= stepIdx ? 'bg-primary' : 'bg-muted')
                }
              />
              <p
                className={
                  'mt-2 flex items-center gap-1.5 text-xs font-medium ' +
                  (active ? 'text-foreground' : done ? 'text-primary' : 'text-muted-foreground')
                }
              >
                <span
                  className={
                    'grid h-5 w-5 place-items-center rounded-full text-[0.625rem] font-bold ' +
                    (i <= stepIdx ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')
                  }
                >
                  {done ? <Check className="h-3 w-3" /> : i + 1}
                </span>
                <span className="hidden sm:inline">{STEP_LABELS[s]}</span>
              </p>
            </li>
          );
        })}
      </ol>

      {/* Step: Items */}
      {step === 'items' && (
        <div className="mt-8">
          {items.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-border py-16 text-center">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-primary/10 text-primary">
                <ShoppingBag className="h-7 w-7" />
              </span>
              <h2 className="mt-5 font-display text-xl font-semibold">Your order is empty</h2>
              <p className="mt-1 text-sm text-muted-foreground">Add dishes from the menu to get started.</p>
              <Button asChild size="xl" className="mt-6">
                <Link to="/menu">Browse the menu</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map(({ item, quantity }) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-soft sm:gap-4 sm:p-4"
                >
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-16 w-16 shrink-0 rounded-xl object-cover sm:h-20 sm:w-20"
                    />
                  ) : (
                    <ImagePlaceholder className="h-16 w-16 shrink-0 rounded-xl sm:h-20 sm:w-20" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{item.name}</p>
                    <p className="text-sm text-muted-foreground">{formatPeso(item.price)} / serving</p>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex items-center rounded-full border border-border">
                        <button
                          type="button"
                          onClick={() => setQuantity(item.id, quantity - 1)}
                          className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:text-foreground"
                          aria-label="Decrease"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-9 text-center text-sm font-semibold tabular-nums">{quantity}</span>
                        <button
                          type="button"
                          onClick={() => setQuantity(item.id, quantity + 1)}
                          className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:text-foreground"
                          aria-label="Increase"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(item.id)}
                        className="text-muted-foreground transition hover:text-destructive"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="shrink-0 font-display text-lg font-semibold">
                    {formatPeso(item.price * quantity)}
                  </p>
                </div>
              ))}
              <div className="flex items-center justify-between rounded-2xl border border-border bg-secondary px-4 py-3">
                <Link to="/menu" className="text-sm font-semibold text-primary hover:underline">
                  + Add more dishes
                </Link>
                <p className="text-sm font-semibold">
                  Estimated total <span className="text-primary">{formatPeso(total)}</span>
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Step: Event details */}
      {step === 'details' && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <Field
            label="Event date"
            icon={<CalendarDays className="h-4 w-4" />}
            hint={`We need at least ${policy.minLeadDays} day${policy.minLeadDays === 1 ? '' : 's'}' notice to prepare.`}
          >
            <Input
              type="date"
              min={minEventDate}
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
            />
          </Field>
          <Field label="Event time" icon={<Clock className="h-4 w-4" />}>
            <Input type="time" value={eventTime} onChange={(e) => setEventTime(e.target.value)} />
          </Field>
          <Field label="Venue / location" icon={<MapPin className="h-4 w-4" />} className="sm:col-span-2">
            <Input
              placeholder="e.g. 123 Main St, Makati"
              maxLength={300}
              value={eventLocation}
              onChange={(e) => setEventLocation(e.target.value)}
            />
          </Field>
          <Field
            label="Number of guests"
            icon={<Users className="h-4 w-4" />}
            hint={`We cater events of ${policy.minGuests} guests or more.`}
          >
            <Input
              type="number"
              min={policy.minGuests}
              placeholder="e.g. 50"
              value={guestCount}
              onChange={(e) => setGuestCount(e.target.value)}
            />
          </Field>
          <div className="sm:col-span-2">
            <Label>Special requests (optional)</Label>
            <textarea
              className="mt-1.5 flex min-h-[96px] w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-soft outline-none transition placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="Allergies, dietary restrictions, setup preferences…"
              maxLength={1000}
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
            />
          </div>
        </div>
      )}

      {/* Step: Contact */}
      {step === 'contact' && (
        <div className="mt-8 grid gap-4">
          <Field label="Full name" icon={<UserRound className="h-4 w-4" />}>
            <Input maxLength={120} value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
          </Field>
          <Field label="Email">
            <Input type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} />
          </Field>
          <Field label="Contact number" hint="So we can call to confirm your order.">
            <Input
              type="tel"
              placeholder="e.g. 09xx-xxx-xxxx"
              maxLength={20}
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
            />
          </Field>
          <div aria-hidden="true" className="absolute -left-[9999px] top-0 h-px w-px overflow-hidden">
            <label htmlFor="website">Website</label>
            <input
              id="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>
        </div>
      )}

      {/* Step: Review */}
      {step === 'review' && (
        <div className="mt-8 space-y-4">
          <ReviewCard title="Your menu">
            <div className="space-y-2 text-sm">
              {items.map(({ item, quantity }) => (
                <div key={item.id} className="flex justify-between gap-3">
                  <span className="text-muted-foreground">
                    {item.name} <span className="text-foreground">× {quantity}</span>
                  </span>
                  <span className="font-medium">{formatPeso(item.price * quantity)}</span>
                </div>
              ))}
              <div className="flex justify-between border-t border-border pt-2 font-semibold">
                <span>Estimated total</span>
                <span className="text-primary">{formatPeso(total)}</span>
              </div>
            </div>
          </ReviewCard>

          <ReviewCard title="Event details">
            <dl className="grid gap-1.5 text-sm sm:grid-cols-2">
              <Detail label="Date" value={eventDate} />
              <Detail label="Time" value={eventTime} />
              <Detail label="Venue" value={eventLocation} />
              <Detail label="Guests" value={guestCount} />
              {specialRequests && <Detail label="Notes" value={specialRequests} className="sm:col-span-2" />}
            </dl>
          </ReviewCard>

          <ReviewCard title="Contact">
            <div className="space-y-0.5 text-sm">
              <p className="font-medium">{customerName}</p>
              <p className="text-muted-foreground">{customerEmail}</p>
              <p className="text-muted-foreground">{customerPhone}</p>
            </div>
          </ReviewCard>

          {error && <p className="text-sm text-destructive">{error}</p>}
          <p className="text-center text-xs text-muted-foreground">
            This is a request — our team will review and call you to confirm before your event.
          </p>
        </div>
      )}

      {/* Navigation */}
      <div className="mt-8 flex items-center justify-between">
        <Button variant="ghost" size="lg" disabled={stepIdx === 0} onClick={() => setStep(STEPS[stepIdx - 1])}>
          <ChevronLeft className="mr-1 h-4 w-4" />
          Back
        </Button>

        {step === 'review' ? (
          <Button size="xl" disabled={submitting} onClick={handleSubmit}>
            {submitting ? 'Submitting…' : 'Submit order'}
          </Button>
        ) : (
          <Button size="xl" disabled={!canAdvance()} onClick={() => setStep(STEPS[stepIdx + 1])}>
            Continue
            <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        )}
      </div>
    </section>
  );
}

function Field({
  label,
  icon,
  hint,
  className,
  children,
}: {
  label: string;
  icon?: ReactNode;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <Label className="flex items-center gap-1.5">
        {icon && <span className="text-muted-foreground">{icon}</span>}
        {label}
      </Label>
      <div className="mt-1.5">{children}</div>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function ReviewCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
      <h3 className="mb-3 font-display text-base font-semibold">{title}</h3>
      {children}
    </div>
  );
}

function Detail({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={className}>
      <dt className="inline text-muted-foreground">{label}: </dt>
      <dd className="inline font-medium">{value}</dd>
    </div>
  );
}

export default OrderPage;
