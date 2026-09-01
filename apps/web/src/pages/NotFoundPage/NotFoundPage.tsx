import { Button } from '@repo/ui';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="mx-auto flex w-full max-w-xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <p className="font-display text-7xl font-bold text-primary">404</p>
      <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-2 text-muted-foreground">
        The page you're looking for doesn't exist or has moved.
      </p>
      <Button asChild size="xl" className="mt-7">
        <Link to="/">Back to home</Link>
      </Button>
    </section>
  );
}

export default NotFoundPage;
