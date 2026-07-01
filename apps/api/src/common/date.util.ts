/**
 * Start of the given day in UTC (00:00:00.000Z).
 *
 * Event dates are stored at UTC midnight (the order form submits a date-only
 * value). Using this as the inclusive lower bound for "upcoming" queries keeps
 * an event visible for the whole of its event day instead of dropping off the
 * moment `now` passes the stored midnight timestamp.
 */
export function startOfUtcDay(now: Date = new Date()): Date {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}
