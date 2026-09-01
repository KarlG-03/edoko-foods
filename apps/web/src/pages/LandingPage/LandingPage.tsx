import { Button, Skeleton } from '@repo/ui';
import { ArrowRight, Clock, Heart, MapPin, Phone, UtensilsCrossed } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ImagePlaceholder } from '@/components/ImagePlaceholder';
import { MenuCard } from '@/components/MenuCard';
import { BRAND, HERO_IMAGE_URL, HIGHLIGHTS, STEPS } from '@/config';
import { publicJson } from '@/lib/api';
import type { MenuItem } from '@/lib/types';

const HIGHLIGHT_ICONS = { utensils: UtensilsCrossed, clock: Clock, mapPin: MapPin, heart: Heart } as const;

export function LandingPage() {
  const [featured, setFeatured] = useState<MenuItem[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    publicJson<MenuItem[]>('/api/menu')
      .then((data) => !cancelled && setFeatured(data.slice(0, 3)))
      .catch(() => !cancelled && setFeatured([]));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-sidebar">
        <img
          src={HERO_IMAGE_URL}
          alt=""
          aria-hidden
          loading="eager"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/30" />
        <div className="relative mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-28 lg:py-32">
          <div className="max-w-2xl animate-fade-up">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-gold">
              {BRAND.tagline} · {BRAND.location}
            </p>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Unforgettable food for every occasion.
            </h1>
            <p className="mt-5 max-w-md text-lg text-white/80">{BRAND.blurb}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="xl">
                <Link to="/order">
                  Start your order <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="xl"
                className="border-white/30 bg-white/10 text-white backdrop-blur hover:bg-white/20 hover:text-white"
              >
                <Link to="/menu">Browse the menu</Link>
              </Button>
            </div>
            <dl className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-white/20 pt-6">
              {[
                ['500+', 'Events catered'],
                ['10–1,000', 'Guests served'],
                ['100%', 'Made to order'],
              ].map(([n, l]) => (
                <div key={l}>
                  <dt className="whitespace-nowrap font-display text-xl font-semibold text-white sm:text-2xl">
                    {n}
                  </dt>
                  <dd className="mt-0.5 text-xs text-white/65">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="relative z-10 mx-auto -mt-6 w-full max-w-6xl px-4 sm:px-6">
        <div className="stagger grid gap-6 rounded-3xl border border-border bg-card p-6 shadow-card sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map(({ icon, title, text }) => {
            const Icon = HIGHLIGHT_ICONS[icon];
            return (
              <div key={title} className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold">{title}</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured dishes */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">From the kitchen</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight">Signature dishes</h2>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary transition-all hover:gap-2"
          >
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {!featured ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-80 w-full rounded-2xl" />
            ))}
          </div>
        ) : featured.length > 0 ? (
          <div className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((m) => (
              <MenuCard key={m.id} item={m} />
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">New dishes are on the way — check back soon.</p>
        )}
      </section>

      {/* Story */}
      <section className="bg-secondary">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:gap-14">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">Our story</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              Crafted with care, served with heart.
            </h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">{BRAND.story}</p>
            <Button asChild variant="outline" size="lg" className="mt-7">
              <Link to="/menu">
                Explore the menu <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
          <div className="grid grid-cols-[1.4fr_1fr] gap-4">
            <ImagePlaceholder
              label="Kitchen at work"
              className="aspect-[4/5] rounded-2xl border border-border"
            />
            <div className="grid gap-4">
              <ImagePlaceholder label="Event setup" className="rounded-2xl border border-border" />
              <ImagePlaceholder label="The team" className="rounded-2xl border border-border" />
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="max-w-xl">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">How it works</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight">
            From first browse to final bite, in four steps
          </h2>
        </div>
        <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <li key={step.title} className="rounded-2xl border border-border bg-card p-6 shadow-soft">
              <span className="font-display text-sm font-semibold text-primary">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-3 font-semibold">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* CTA band */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20">
        <div className="grid items-center gap-8 rounded-3xl bg-sidebar px-6 py-12 text-sidebar-foreground sm:px-12 sm:py-14 lg:grid-cols-[1.4fr_auto]">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Ready to plan your event?
            </h2>
            <p className="mt-3 max-w-lg text-sidebar-foreground/75">
              Tell us about your occasion and let our kitchen handle the food. We confirm every order
              personally before your event.
            </p>
          </div>
          <div className="flex flex-col items-start gap-4">
            <Button asChild variant="accent" size="xl">
              <Link to="/order">
                Get started <ArrowRight className="h-5 w-5" />
              </Link>
            </Button>
            <a
              href={`tel:${BRAND.phone.replace(/\s/g, '')}`}
              className="inline-flex items-center gap-2 text-sm font-medium text-sidebar-foreground/75 transition-colors hover:text-white"
            >
              <Phone className="h-4 w-4" /> {BRAND.phone}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

export default LandingPage;
