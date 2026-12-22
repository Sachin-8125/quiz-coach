import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { BookOpen, Sparkles, ListChecks, Target, RotateCcw, CheckCircle2, XCircle, ArrowRight, Lightbulb } from 'lucide-react'

type Props = {
  onStart: () => void
}

const FEATURES = [
  {
    icon: FileTextIcon,
    title: 'Load your notes',
    description: 'Paste any study material — lecture notes, textbook summaries, your own write-ups.',
  },
  {
    icon: ListChecks,
    title: 'Get a quiz instantly',
    description: 'Questions are generated straight from your notes, at the difficulty you choose.',
  },
  {
    icon: Target,
    title: 'Feedback from your notes',
    description: 'Every answer is explained using your own material, so you learn the right way.',
  },
  {
    icon: RotateCcw,
    title: 'Retry what you missed',
    description: 'Drill only the questions you got wrong until they stick.',
  },
]

function FileTextIcon(props: { className?: string }) {
  return <BookOpen {...props} />
}

export function LandingPage({ onStart }: Props) {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-semibold text-foreground">
            <div className="w-7 h-7 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
              <BookOpen className="h-3.5 w-3.5" />
            </div>
            Quiz Coach
          </div>
          <Button size="sm" onClick={onStart} className="gap-1.5">
            Sign in
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-linear-to-b from-muted/60 via-transparent to-transparent" />
        <div className="relative max-w-5xl mx-auto px-4 pt-16 pb-14 sm:pt-24 sm:pb-20 text-center">
          <Badge variant="secondary" className="mb-5 gap-1.5 px-3 py-1">
            <Sparkles className="h-3.5 w-3.5" />
            Turn notes into quizzes
          </Badge>
          <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-foreground leading-[1.1] max-w-3xl mx-auto">
            Study smarter with quizzes made from <span className="text-primary">your own notes</span>
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Paste your study notes, and Quiz Coach builds a short quiz from them — one question
            at a time, with feedback grounded in exactly what you&apos;re studying.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button size="lg" onClick={onStart} className="h-12 px-8 text-base gap-2 shadow-lg">
              Start quizzing free
              <ArrowRight className="h-5 w-5" />
            </Button>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">Free account · No credit card</p>
        </div>
      </section>

      {/* Interactive demo */}
      <section className="max-w-5xl mx-auto px-4 pb-16">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold tracking-tight">Try it right now</h2>
          <p className="text-muted-foreground text-sm mt-1">
            Here&apos;s a question generated from a real note. Answer it — no account needed.
          </p>
        </div>
        <DemoQuestion />
      </section>

      {/* How it works */}
      <section className="border-t bg-muted/30">
        <div className="max-w-5xl mx-auto px-4 py-16">
          <h2 className="text-2xl font-bold tracking-tight text-center">How it works</h2>
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map((f, i) => (
              <div key={f.title} className="relative rounded-xl border bg-card p-5 shadow-sm">
                <span className="absolute top-4 right-4 text-3xl font-black text-muted-foreground/15">
                  {i + 1}
                </span>
                <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-3">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-foreground">{f.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="max-w-5xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold tracking-tight">Ready to ace your next exam?</h2>
        <p className="mt-2 text-muted-foreground">Your notes already have the answers. Let&apos;s turn them into practice.</p>
        <Button size="lg" onClick={onStart} className="mt-6 h-12 px-8 text-base gap-2">
          Create your free account
          <ArrowRight className="h-5 w-5" />
        </Button>
      </section>

      <footer className="border-t py-6">
        <p className="text-center text-sm text-muted-foreground">Quiz Coach — learn from what you write.</p>
      </footer>
    </div>
  )
}

function DemoQuestion() {
  const [answer, setAnswer] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [showHint, setShowHint] = useState(false)

  const correct = answer.toLowerCase().includes('chlorophyll') || answer.toLowerCase().includes('chloroplast')

  return (
    <Card className="max-w-xl mx-auto shadow-lg">
      <CardContent className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <Badge variant="outline" className="text-xs">Sample · Biology</Badge>
          <span className="text-xs text-muted-foreground">Question 1 of 1</span>
        </div>
        <p className="text-base font-medium leading-snug">
          According to the notes, what is found in chloroplasts and gives plants their green color?
        </p>

        <textarea
          className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm resize-none placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          rows={2}
          placeholder="Type your answer here…"
          value={answer}
          disabled={submitted}
          onChange={e => setAnswer(e.target.value)}
        />

        {!submitted && (
          <div className="space-y-3">
            {showHint && (
              <div className="flex gap-2 items-start rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 p-3">
                <Lightbulb className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-sm text-amber-800 dark:text-amber-300">
                  It&apos;s the pigment that absorbs light energy.
                </p>
              </div>
            )}
            <div className="flex gap-2">
              <Button
                className="flex-1 gap-2"
                disabled={!answer.trim()}
                onClick={() => setSubmitted(true)}
              >
                Submit Answer
                <ArrowRight className="h-4 w-4" />
              </Button>
              {!showHint && (
                <Button variant="outline" onClick={() => setShowHint(true)} className="gap-1.5">
                  <Lightbulb className="h-3.5 w-3.5" />
                  Hint
                </Button>
              )}
            </div>
          </div>
        )}

        {submitted && (
          <div
            className={`flex gap-3 items-start rounded-lg p-3 border ${
              correct
                ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800/50'
                : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800/50'
            }`}
          >
            {correct
              ? <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400 shrink-0 mt-0.5" />
              : <XCircle className="h-5 w-5 text-red-500 dark:text-red-400 shrink-0 mt-0.5" />}
            <div className="min-w-0">
              <p className={`text-sm font-semibold ${correct ? 'text-green-800 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
                {correct ? 'Correct!' : 'Not quite'}
              </p>
              <p className={`text-sm mt-0.5 ${correct ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                {correct
                  ? 'The notes say chloroplasts contain chlorophyll, the green pigment that absorbs light.'
                  : 'According to the notes: chloroplasts contain the green pigment chlorophyll.'}
              </p>
            </div>
          </div>
        )}

        {submitted && (
          <Button variant="outline" className="w-full gap-2" onClick={() => { setAnswer(''); setSubmitted(false); setShowHint(false) }}>
            <RotateCcw className="h-4 w-4" />
            Try again
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

export default LandingPage
