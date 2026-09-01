import { useEffect, useState } from 'react';
import { Bell, BellOff, CalendarClock, CheckCircle2, Mail, ShoppingBag } from 'lucide-react';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from '@repo/ui';
import { adminFetch } from '@/lib/api';
import type { NotificationSetting } from '@/lib/types';

type Toggle = {
  key: keyof Pick<NotificationSetting, 'notifyOnNewOrder' | 'enableInApp' | 'enableEmail'>;
  icon: React.ReactNode;
  label: string;
  description: string;
};

const NEW_ORDER_TOGGLES: Toggle[] = [
  {
    key: 'notifyOnNewOrder',
    icon: <ShoppingBag className="size-4" />,
    label: 'New Order Alerts',
    description: 'Get notified every time a customer places a catering order.',
  },
];

const CHANNEL_TOGGLES: Toggle[] = [
  {
    key: 'enableInApp',
    icon: <Bell className="size-4" />,
    label: 'In-App Notifications',
    description: 'Show alerts in the notification bell in the header.',
  },
  {
    key: 'enableEmail',
    icon: <Mail className="size-4" />,
    label: 'Email Notifications',
    description: 'Send an email to your admin account for each alert.',
  },
];

function ToggleRow({
  toggle,
  checked,
  onChange,
  disabled,
}: {
  toggle: Toggle;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-4 rounded-xl border p-4 transition-colors ${
        checked ? 'border-primary/40 bg-primary/5' : 'border-border bg-card'
      } ${disabled ? 'cursor-not-allowed opacity-50' : 'hover:border-primary/30'}`}
    >
      <div className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg ${checked ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
        {toggle.icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold">{toggle.label}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{toggle.description}</p>
      </div>
      <div className="mt-1 shrink-0">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only"
        />
        <div
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
            checked ? 'bg-primary' : 'bg-muted-foreground/30'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 translate-x-1 rounded-full bg-white shadow transition-transform ${
              checked ? 'translate-x-6' : ''
            }`}
          />
        </div>
      </div>
    </label>
  );
}

export function NotificationSettingsPage() {
  const [settings, setSettings] = useState<NotificationSetting | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    adminFetch<NotificationSetting>('/api/notifications/settings')
      .then(setSettings)
      .catch(() => setError('Could not load notification settings.'))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    if (!settings) return;
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      const updated = await adminFetch<NotificationSetting>('/api/notifications/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          notifyOnNewOrder: settings.notifyOnNewOrder,
          enableInApp: settings.enableInApp,
          enableEmail: settings.enableEmail,
          reminderHoursBefore: settings.reminderHoursBefore,
        }),
      });
      setSettings(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setError('Failed to save settings. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="p-4 sm:p-6 space-y-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="p-4 sm:p-6">
        <p className="text-sm text-destructive">{error || 'Could not load notification settings.'}</p>
      </div>
    );
  }

  const channelsDisabled = !settings.notifyOnNewOrder;

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">Notification Settings</h1>
        <p className="text-sm text-muted-foreground">
          Control how and when you receive alerts about orders and upcoming events.
        </p>
      </div>

      {/* New Order Alerts */}
      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">New Order Alerts</h2>
          <p className="text-xs text-muted-foreground">Triggers when a customer submits an order from the website.</p>
        </div>
        {NEW_ORDER_TOGGLES.map((t) => (
          <ToggleRow
            key={t.key}
            toggle={t}
            checked={settings[t.key] as boolean}
            onChange={(v) => setSettings({ ...settings, [t.key]: v })}
          />
        ))}
      </section>

      {/* Delivery Channels */}
      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Delivery Channels</h2>
          <p className="text-xs text-muted-foreground">
            How you receive alerts — applies to new orders and event reminders.
            {channelsDisabled && (
              <span className="ml-1 text-amber-600 font-medium">Enable new order alerts above to activate.</span>
            )}
          </p>
        </div>
        {CHANNEL_TOGGLES.map((t) => (
          <ToggleRow
            key={t.key}
            toggle={t}
            checked={settings[t.key] as boolean}
            onChange={(v) => setSettings({ ...settings, [t.key]: v })}
            disabled={channelsDisabled}
          />
        ))}
      </section>

      {/* Event Reminders */}
      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">Event Reminders</h2>
          <p className="text-xs text-muted-foreground">Automatically remind you before each upcoming catering event.</p>
        </div>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <CalendarClock className="size-4 text-muted-foreground" />
              Remind me this many hours before an event
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center gap-3">
              <Input
                id="reminderHours"
                type="number"
                min={1}
                max={168}
                value={settings.reminderHoursBefore}
                onChange={(e) =>
                  setSettings({ ...settings, reminderHoursBefore: parseInt(e.target.value, 10) || 24 })
                }
                className="w-24"
              />
              <Label htmlFor="reminderHours" className="text-sm text-muted-foreground">hours before</Label>
            </div>
            <p className="text-xs text-muted-foreground">
              Minimum 1 hour · Maximum 168 hours (7 days). Checked every hour.
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Save */}
      <div className="flex items-center gap-3 pt-2">
        <Button disabled={saving} onClick={handleSave} size="lg">
          {saving ? 'Saving...' : 'Save Settings'}
        </Button>
        {saved && (
          <span className="flex items-center gap-1.5 text-sm font-medium text-green-600">
            <CheckCircle2 className="size-4" /> Saved
          </span>
        )}
        {error && !saving && (
          <span className="flex items-center gap-1.5 text-sm text-destructive">
            <BellOff className="size-4" /> {error}
          </span>
        )}
      </div>
    </div>
  );
}
