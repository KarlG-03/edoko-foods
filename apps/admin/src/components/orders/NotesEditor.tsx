import { useState } from 'react';
import { Button, Label, Textarea } from '@repo/ui';
import { errorMessage } from '@/lib/api';

type Props = {
  draft: string;
  saved: string;
  onDraftChange: (draft: string) => void;
  onSave: () => Promise<void>;
};

export function NotesEditor({ draft, saved, onDraftChange, onSave }: Props) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const dirty = draft !== saved;

  async function handleSave() {
    setSaving(true);
    setMessage('');
    try {
      await onSave();
      setMessage('Saved');
    } catch (err) {
      setMessage(errorMessage(err, 'Could not save the note'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-2">
      <Label htmlFor="order-notes">Notes</Label>
      <Textarea
        id="order-notes"
        rows={6}
        maxLength={2000}
        placeholder="Food, requests, deposit, reminders…"
        value={draft}
        onChange={(e) => {
          setMessage('');
          onDraftChange(e.target.value);
        }}
      />
      <div className="flex items-center gap-3">
        <Button className="h-11 px-4" disabled={!dirty || saving} onClick={handleSave}>
          {saving ? 'Saving…' : 'Save note'}
        </Button>
        <p className="text-sm text-muted-foreground" role="status">
          {message || (dirty ? 'Not saved yet' : '')}
        </p>
      </div>
    </section>
  );
}
