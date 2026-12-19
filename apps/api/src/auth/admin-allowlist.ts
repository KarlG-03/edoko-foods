import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * The addresses in ADMIN_EMAILS (comma-separated) are the only ones that may
 * sign in. An empty list lets nobody in.
 */
@Injectable()
export class AdminAllowlist {
  private readonly log = new Logger(AdminAllowlist.name);
  private readonly emails: ReadonlySet<string>;

  constructor(config: ConfigService) {
    const raw = config.get<string>('ADMIN_EMAILS') ?? '';
    this.emails = new Set(raw.split(',').map(normalizeEmail).filter(Boolean));
    if (this.emails.size === 0) {
      this.log.error('ADMIN_EMAILS is empty; nobody can sign in');
    }
  }

  isAllowed(email: string): boolean {
    return this.emails.has(normalizeEmail(email));
  }
}
