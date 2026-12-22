import { useState, useEffect } from 'react'
import { supabase, type StudyNote } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Plus, FileText, Trash2, Pencil, X, Check } from 'lucide-react'


type Props = {
  onSelectNote: (note: StudyNote) => void
}

type FormMode = 'idle' | 'create' | 'edit'

const SAMPLE_NOTES: Array<{ title: string; topic: string; content: string }> = [
  {
    title: 'Photosynthesis',
    topic: 'Biology',
    content:
      'Photosynthesis is the process by which plants use sunlight, water, and carbon dioxide to produce glucose and oxygen. The process takes place primarily in the chloroplasts, which contain the green pigment chlorophyll. Chlorophyll absorbs light energy, primarily from the red and blue parts of the visible spectrum. The light reactions convert solar energy into chemical energy in the form of ATP and NADPH. The Calvin cycle uses that chemical energy to convert carbon dioxide into organic compounds like glucose. The overall equation is: 6CO2 + 6H2O + light energy → C6H12O6 + 6O2.',
  },
  {
    title: 'The French Revolution',
    topic: 'History',
    content:
      'The French Revolution was a period of radical political and societal change in France that began with the Estates General of 1789. It was triggered by financial crisis, social inequality, and Enlightenment ideas. The storming of the Bastille on July 14, 1789 is considered its symbolic starting point. The Revolution abolished the monarchy and established the First French Republic. Key figures include Robespierre, who led the Reign of Terror, and Napoleon Bonaparte, who rose to power after the Revolution. The Declaration of the Rights of Man and of the Citizen was adopted in 1789, establishing principles of liberty and equality.',
  },
  {
    title: 'Newton\'s Laws of Motion',
    topic: 'Physics',
    content:
      "Newton's First Law states that an object at rest stays at rest, and an object in motion stays in motion with the same speed and direction unless acted upon by an unbalanced force. Newton's Second Law states that the force acting on an object is equal to the mass of the object multiplied by its acceleration: F = ma. Newton's Third Law states that for every action there is an equal and opposite reaction. These three laws form the foundation of classical mechanics. Isaac Newton published these laws in Principia Mathematica in 1687.",
  },
]

export function NotesPage({ onSelectNote }: Props) {
  const { user } = useAuth()
  const [notes, setNotes] = useState<StudyNote[]>([])
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState<FormMode>('idle')
  const [editingNote, setEditingNote] = useState<StudyNote | null>(null)

  // Form state
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [topic, setTopic] = useState('')
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    if (!user) return

    const load = async () => {
      const { data, error } = await supabase
        .from('study_notes')
        .select('*')
        .order('created_at', { ascending: false })
      if (!error && data) setNotes(data as StudyNote[])
      setLoading(false)
    }

    void load()
  }, [user, refreshKey])

  const openCreate = () => {
    setEditingNote(null)
    setTitle(''); setContent(''); setTopic(''); setDifficulty('medium')
    setFormError(null)
    setMode('create')
  }

  const openEdit = (note: StudyNote) => {
    setEditingNote(note)
    setTitle(note.title); setContent(note.content); setTopic(note.topic ?? ''); setDifficulty(note.difficulty)
    setFormError(null)
    setMode('edit')
  }

  const cancel = () => { setMode('idle'); setEditingNote(null) }

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      setFormError('Title and notes content are required.')
      return
    }
    setSaving(true)
    setFormError(null)

    if (mode === 'edit' && editingNote) {
      const { error } = await supabase
        .from('study_notes')
        .update({ title: title.trim(), content: content.trim(), topic: topic.trim() || null, difficulty, updated_at: new Date().toISOString() })
        .eq('id', editingNote.id)
      if (error) { setFormError(error.message); setSaving(false); return }
    } else {
      const { error } = await supabase
        .from('study_notes')
        .insert({ title: title.trim(), content: content.trim(), topic: topic.trim() || null, difficulty })
      if (error) { setFormError(error.message); setSaving(false); return }
    }

    setSaving(false)
    setMode('idle')
    setEditingNote(null)
    setRefreshKey(k => k + 1)
  }

  const handleDelete = async (id: string) => {
    await supabase.from('study_notes').delete().eq('id', id)
    setRefreshKey(k => k + 1)
  }

  const loadSample = async (sample: typeof SAMPLE_NOTES[0]) => {
    const { error } = await supabase
      .from('study_notes')
      .insert({ title: sample.title, content: sample.content, topic: sample.topic, difficulty: 'medium' })
    if (!error) setRefreshKey(k => k + 1)
  }

  const difficultyColor = (d: string) => {
    if (d === 'easy') return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
    if (d === 'hard') return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
    return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Study Notes</h2>
          <p className="text-muted-foreground text-sm mt-0.5">Add your notes, then generate a quiz from them.</p>
        </div>
        {mode === 'idle' && (
          <Button onClick={openCreate} className="gap-2">
            <Plus className="h-4 w-4" />
            New Note
          </Button>
        )}
      </div>

      {/* Form */}
      {mode !== 'idle' && (
        <Card className="border-primary/20 shadow-md">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">{mode === 'create' ? 'Add New Note' : 'Edit Note'}</CardTitle>
              <button onClick={cancel} className="text-muted-foreground hover:text-foreground transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="note-title">Title</Label>
                <Input id="note-title" placeholder="e.g. Photosynthesis" value={title} onChange={e => setTitle(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="note-topic">Topic (optional)</Label>
                <Input id="note-topic" placeholder="e.g. Biology" value={topic} onChange={e => setTopic(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="note-content">Notes Content</Label>
              <Textarea
                id="note-content"
                placeholder="Paste or type your study notes here…"
                value={content}
                onChange={e => setContent(e.target.value)}
                rows={8}
                className="resize-none font-mono text-sm"
              />
              <p className="text-xs text-muted-foreground">{content.length} characters · {content.split(/\s+/).filter(Boolean).length} words</p>
            </div>
            <div className="space-y-1.5">
              <Label>Difficulty</Label>
              <Select value={difficulty} onValueChange={(v) => setDifficulty(v as 'easy' | 'medium' | 'hard')}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {formError && <p className="text-sm text-destructive">{formError}</p>}
            <div className="flex gap-2">
              <Button onClick={handleSave} disabled={saving} className="gap-2">
                <Check className="h-4 w-4" />
                {saving ? 'Saving…' : 'Save Note'}
              </Button>
              <Button variant="outline" onClick={cancel}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sample notes */}
      {notes.length === 0 && !loading && mode === 'idle' && (
        <Card className="bg-muted/40 border-dashed">
          <CardHeader>
            <CardTitle className="text-base">No notes yet</CardTitle>
            <CardDescription>Add your own notes or try a sample to get started.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_NOTES.map(s => (
                <Button key={s.title} variant="outline" size="sm" onClick={() => loadSample(s)}>
                  Load &quot;{s.title}&quot; sample
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Notes list */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-24 rounded-lg bg-muted/50 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {notes.map(note => (
            <Card
              key={note.id}
              className="group cursor-pointer hover:shadow-md hover:border-primary/30 transition-all duration-200"
              onClick={() => onSelectNote(note)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="mt-0.5 shrink-0 w-9 h-9 rounded-lg bg-muted flex items-center justify-center">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-foreground leading-tight">{note.title}</h3>
                        {note.topic && (
                          <Badge variant="secondary" className="text-xs">{note.topic}</Badge>
                        )}
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${difficultyColor(note.difficulty)}`}>
                          {note.difficulty}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                        {note.content}
                      </p>
                      <p className="text-xs text-muted-foreground/70 mt-1.5">
                        {note.content.split(/\s+/).filter(Boolean).length} words · Click to quiz yourself
                      </p>
                    </div>
                  </div>
                  <div
                    className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                    onClick={e => e.stopPropagation()}
                  >
                    <button
                      className="p-1.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                      onClick={() => openEdit(note)}
                      title="Edit note"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      className="p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                      onClick={() => handleDelete(note.id)}
                      title="Delete note"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

export default NotesPage
