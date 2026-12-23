import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { CreateNoteInput } from '@shared/ipc'

interface NoteFormProps {
  pending?: boolean
  /** Resolves to `true` on success, which clears the form. */
  onSubmit: (input: CreateNoteInput) => Promise<boolean>
}

export function NoteForm({ pending = false, onSubmit }: NoteFormProps): React.JSX.Element {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')

  async function handleSubmit(event: React.SyntheticEvent): Promise<void> {
    event.preventDefault()
    if (await onSubmit({ title, content })) {
      setTitle('')
      setContent('')
    }
  }

  return (
    <form className="flex gap-2" onSubmit={handleSubmit}>
      <Input
        aria-label="標題"
        placeholder="標題"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <Input
        aria-label="內容"
        placeholder="內容"
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <Button type="submit" disabled={pending || !title.trim()}>
        新增
      </Button>
    </form>
  )
}
