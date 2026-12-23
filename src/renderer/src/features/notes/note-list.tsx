import { Trash2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { Note } from '@shared/ipc'

interface NoteListProps {
  notes: Note[]
  loading?: boolean
  onRemove: (id: number) => void
}

export function NoteList({ notes, loading = false, onRemove }: NoteListProps): React.JSX.Element {
  if (loading) return <p className="text-sm text-muted-foreground">載入中…</p>
  if (notes.length === 0) return <p className="text-sm text-muted-foreground">尚無筆記</p>

  return (
    <ul className="space-y-3">
      {notes.map((note) => (
        <li key={note.id}>
          <Card>
            <CardHeader>
              <CardTitle>{note.title}</CardTitle>
              <CardDescription>{note.content}</CardDescription>
              <CardAction>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`刪除 ${note.title}`}
                  onClick={() => onRemove(note.id)}
                >
                  <Trash2Icon />
                </Button>
              </CardAction>
            </CardHeader>
          </Card>
        </li>
      ))}
    </ul>
  )
}
