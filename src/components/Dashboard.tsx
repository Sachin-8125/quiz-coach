import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { type StudyNote } from '@/lib/supabase'
import { NotesPage } from '@/pages/NotesPage'
import { QuizPage } from '@/pages/QuizPage'
import { Button } from '@/components/ui/button'
import { BookOpen, LogOut, Moon, Sun } from 'lucide-react'
import { useTheme } from '@/components/theme-provider'

type AppView = { type: 'notes' } | { type: 'quiz'; note: StudyNote }

export function Dashboard() {
  const { user, signOut } = useAuth()
  const { theme, setTheme } = useTheme()
  const [view, setView] = useState<AppView>({ type: 'notes' })

  const handleSelectNote = (note: StudyNote) => {
    setView({ type: 'quiz', note })
  }

  const handleBack = () => {
    setView({ type: 'notes' })
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top nav */}
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <button
            className="flex items-center gap-2.5 font-semibold text-foreground hover:text-primary transition-colors"
            onClick={handleBack}
          >
            <div className="w-7 h-7 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
              <BookOpen className="h-3.5 w-3.5" />
            </div>
            <span className="hidden sm:inline">Quiz Coach</span>
          </button>

          <nav className="flex items-center gap-1">
            {/* Breadcrumb */}
            {view.type === 'quiz' && (
              <div className="flex items-center gap-1 text-sm text-muted-foreground mr-2">
                <button onClick={handleBack} className="hover:text-foreground transition-colors">Notes</button>
                <span>/</span>
                <span className="text-foreground font-medium truncate max-w-32">{view.note.title}</span>
              </div>
            )}

            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              title="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="flex items-center gap-2 ml-1">
              <span className="text-xs text-muted-foreground hidden sm:inline">{user?.email}</span>
              <Button variant="ghost" size="sm" onClick={signOut} className="gap-1.5 h-8 px-2.5">
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline text-xs">Sign out</span>
              </Button>
            </div>
          </nav>
        </div>
      </header>

      {/* Page content */}
      <main className="flex-1">
        {view.type === 'notes' && <NotesPage onSelectNote={handleSelectNote} />}
        {view.type === 'quiz' && <QuizPage note={view.note} onBack={handleBack} />}
      </main>
    </div>
  )
}
