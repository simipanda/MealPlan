import { useRef, useState, type ChangeEvent } from 'react'
import { useApp } from '../context/AppContext'
import { notesMessage } from '../lib/notes'
import { shareFile, shareText } from '../lib/share'
import { makeBackup } from '../lib/storage'

const buttonClass =
  'w-full rounded-xl border border-line bg-cream py-3 text-sm font-semibold text-forest disabled:opacity-50'

export function BackupPanel() {
  const { recipes, restore } = useApp()
  const [message, setMessage] = useState<string | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  const notes = notesMessage(recipes)

  const fileName = `mealplan-backup-${new Date().toLocaleDateString('en-CA')}.txt`

  async function onBackup() {
    const result = await shareFile(fileName, makeBackup())
    setMessage(
      result === 'copied'
        ? 'Backup saved to Downloads. Keep a copy somewhere other than this phone.'
        : null,
    )
  }

  async function onNotes() {
    if (!notes) return
    const result = await shareText(notes)
    setMessage(
      result === 'copied'
        ? 'Notes copied. Paste them wherever you like.'
        : result === 'failed'
          ? 'Could not share the notes from this browser.'
          : null,
    )
  }

  async function onRestore(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    const text = await file.text()
    input.value = ''
    if (
      !window.confirm(
        'Restore this backup? It replaces the plan, shopping list, ratings, notes and settings on this phone.',
      )
    ) {
      return
    }
    setMessage(
      restore(text)
        ? 'Backup restored.'
        : 'That file is not a MealPlan backup. Nothing was changed.',
    )
  }

  return (
    <section className="rounded-2xl border border-line bg-card p-4">
      <h2 className="font-display text-lg text-ink">Backup & notes</h2>
      <p className="mb-3 text-xs text-ink-muted">
        A backup holds your plan, shopping list, ratings, notes and settings.
        Send it to Google Drive or yourself on WhatsApp, so it isn’t only on
        this phone. Today’s file is called{' '}
        <span className="break-all font-semibold">{fileName}</span>.
      </p>
      <div className="space-y-2">
        <button type="button" onClick={onBackup} className={buttonClass}>
          Save backup
        </button>
        <button
          type="button"
          onClick={() => picker.current?.click()}
          className={buttonClass}
        >
          Restore a backup
        </button>
        <input
          ref={picker}
          type="file"
          accept=".txt,.json,text/plain,application/json"
          onChange={onRestore}
          className="hidden"
          aria-label="Backup file"
        />
        <button
          type="button"
          onClick={onNotes}
          disabled={!notes}
          className={buttonClass}
        >
          {notes ? 'Send recipe notes' : 'No recipe notes yet'}
        </button>
      </div>
      {message && (
        <p role="status" className="mt-3 text-sm text-ink">
          {message}
        </p>
      )}
    </section>
  )
}
