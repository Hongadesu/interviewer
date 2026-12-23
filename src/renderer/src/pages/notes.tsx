import { useCreateNoteMutation, useGetNotesQuery, useRemoveNoteMutation } from '@/app/api'
import { NoteForm } from '@/features/notes/note-form'
import { NoteList } from '@/features/notes/note-list'

export function NotesPage(): React.JSX.Element {
  const { data: notes = [], isLoading, error } = useGetNotesQuery()
  const [createNote, created] = useCreateNoteMutation()
  const [removeNote, removed] = useRemoveNoteMutation()
  const failure = error ?? created.error ?? removed.error

  return (
    <section className="space-y-6">
      <h1 className="text-xl font-semibold">筆記</h1>
      <NoteForm
        pending={created.isLoading}
        onSubmit={async (input) => !(await createNote(input)).error}
      />
      {failure && (
        <p role="alert" className="text-sm text-destructive">
          {failure.message ?? '發生未知錯誤'}
        </p>
      )}
      {!error && <NoteList notes={notes} loading={isLoading} onRemove={(id) => removeNote(id)} />}
    </section>
  )
}
