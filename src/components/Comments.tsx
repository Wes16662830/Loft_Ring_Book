import { useState } from 'react';
import type { Comment } from '../data/types.ts';
import { useModel, useStore } from '../data/store.tsx';
import { Button, ErrorText, Textarea, useAction } from './ui.tsx';

const dateFmt = new Intl.DateTimeFormat('en-ZA', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function Comments({ birdId, pairingId }: { birdId?: string; pairingId?: string }) {
  const m = useModel();
  const store = useStore();
  const [text, setText] = useState('');
  const { busy, error, run } = useAction();
  const list = (birdId ? m.commentsOfBird.get(birdId) : m.commentsOfPairing.get(pairingId!)) ?? [];

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold">Comments</h2>
      <div className="flex gap-2">
        <Textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a comment" aria-label="New comment" />
        <Button
          disabled={busy || !text.trim()}
          onClick={() =>
            run(async () => {
              await store.insert('comments', [{ bird_id: birdId ?? null, pairing_id: pairingId ?? null, body: text.trim() }]);
              setText('');
            })
          }
        >
          Add
        </Button>
      </div>
      <ErrorText>{error}</ErrorText>
      {list.length === 0 && <p className="text-slate-600 dark:text-slate-400">No comments yet.</p>}
      <ul className="space-y-2">
        {list.map((c) => (
          <CommentRow key={c.id} comment={c} />
        ))}
      </ul>
    </section>
  );
}

function CommentRow({ comment: c }: { comment: Comment }) {
  const store = useStore();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(c.body);
  const { busy, error, run } = useAction();
  return (
    <li className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
      {editing ? (
        <div className="space-y-2">
          <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} aria-label="Edit comment" />
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => { setText(c.body); setEditing(false); }}>Cancel</Button>
            <Button disabled={busy || !text.trim()} onClick={() => run(async () => { await store.update('comments', c.id, { body: text.trim() }); setEditing(false); })}>
              Save
            </Button>
          </div>
        </div>
      ) : (
        <p className="whitespace-pre-wrap">{c.body}</p>
      )}
      <div className="mt-1 flex items-center gap-1">
        <p className="flex-1 text-xs text-slate-600 dark:text-slate-400">{dateFmt.format(new Date(c.created_at))}</p>
        {!editing && (
          <>
            <button type="button" className="min-h-10 px-2 text-sm text-slate-600 underline dark:text-slate-300" onClick={() => setEditing(true)}>Edit</button>
            <button
              type="button"
              className="min-h-10 px-2 text-sm text-red-700 underline dark:text-red-400"
              disabled={busy}
              onClick={() => confirm('Delete this comment?') && run(() => store.remove('comments', c.id))}
            >
              Delete
            </button>
          </>
        )}
      </div>
      <ErrorText>{error}</ErrorText>
    </li>
  );
}
