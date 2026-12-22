import { useState } from 'react'
import { supabase, type StudyNote, type QuizQuestion } from '@/lib/supabase'
import { generateQuestions, gradeAnswer } from '@/lib/quiz-generator'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import { ArrowLeft, Lightbulb, ChevronRight, RotateCcw, Trophy, CheckCircle2, XCircle, ArrowRight } from 'lucide-react'

type Props = {
  note: StudyNote
  onBack: () => void
}

type SessionPhase = 'config' | 'quiz' | 'results'

type LiveQuestion = QuizQuestion & { answered?: boolean; userAnswer?: string; isCorrect?: boolean; feedback?: string }

export function QuizPage({ note, onBack }: Props) {
  const [phase, setPhase] = useState<SessionPhase>('config')
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>(note.difficulty)
  const [questionCount, setQuestionCount] = useState(5)
  const [generating, setGenerating] = useState(false)
  const [genError, setGenError] = useState<string | null>(null)

  // Quiz state
  const [questions, setQuestions] = useState<LiveQuestion[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [userInput, setUserInput] = useState('')
  const [showHint, setShowHint] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [score, setScore] = useState(0)

  // Retry state
  const [retryMode, setRetryMode] = useState(false)

  const startQuiz = async () => {
    setGenerating(true)
    setGenError(null)
    setRetryMode(false)

    const generated = generateQuestions(note.content, questionCount, difficulty)
    if (generated.length === 0) {
      setGenError('Not enough content in these notes to generate questions. Try adding more detail.')
      setGenerating(false)
      return
    }

    // Persist quiz and questions
    const { data: quizData, error: quizError } = await supabase
      .from('quizzes')
      .insert({ note_id: note.id, title: `${note.title} Quiz`, difficulty })
      .select()
      .single()

    if (quizError || !quizData) {
      setGenError('Failed to save quiz. Please try again.')
      setGenerating(false)
      return
    }

    const questionsToInsert = generated.map(q => ({
      quiz_id: quizData.id,
      position: q.position,
      question_text: q.question_text,
      answer_key: q.answer_key,
      hint: q.hint,
    }))

    const { data: savedQuestions, error: qError } = await supabase
      .from('quiz_questions')
      .insert(questionsToInsert)
      .select()

    if (qError || !savedQuestions) {
      setGenError('Failed to save questions. Please try again.')
      setGenerating(false)
      return
    }

    // Create session
    const { data: sessionData, error: sessionError } = await supabase
      .from('quiz_sessions')
      .insert({ quiz_id: quizData.id, total_questions: savedQuestions.length })
      .select()
      .single()

    if (sessionError || !sessionData) {
      setGenError('Failed to start session. Please try again.')
      setGenerating(false)
      return
    }

    const liveQuestions: LiveQuestion[] = savedQuestions.sort((a, b) => a.position - b.position)
    setQuestions(liveQuestions)
    setSessionId(sessionData.id)
    setCurrentIdx(0)
    setScore(0)
    setUserInput('')
    setShowHint(false)
    setSubmitted(false)
    setPhase('quiz')
    setGenerating(false)
  }

  const submitAnswer = async () => {
    if (!userInput.trim() || submitted) return
    setSubmitted(true)

    const current = questions[currentIdx]
    const { correct, feedback } = gradeAnswer(userInput, current.answer_key)
    const newScore = correct ? score + 1 : score
    setScore(newScore)

    // Update local state
    const updated = [...questions]
    updated[currentIdx] = { ...current, answered: true, userAnswer: userInput, isCorrect: correct, feedback }
    setQuestions(updated)

    // Persist answer
    if (sessionId) {
      await supabase.from('session_answers').insert({
        session_id: sessionId,
        question_id: current.id,
        user_answer: userInput,
        is_correct: correct,
        feedback,
      })
    }
  }

  const nextQuestion = async () => {
    const isLast = currentIdx === questions.length - 1
    if (isLast) {
      // Finish session
      if (sessionId) {
        await supabase
          .from('quiz_sessions')
          .update({ score, completed_at: new Date().toISOString() })
          .eq('id', sessionId)
      }
      setPhase('results')
    } else {
      setCurrentIdx(prev => prev + 1)
      setUserInput('')
      setShowHint(false)
      setSubmitted(false)
    }
  }

  const startRetry = () => {
    const missed = questions.filter(q => !q.isCorrect)
    if (missed.length === 0) return
    const retryQuestions = missed.map((q, i) => ({ ...q, answered: false, userAnswer: undefined, isCorrect: undefined, feedback: undefined, position: i + 1 }))
    setRetryMode(true)
    setCurrentIdx(0)
    setScore(0)
    setUserInput('')
    setShowHint(false)
    setSubmitted(false)
    setQuestions(retryQuestions)
    setPhase('quiz')
  }

  const resetAll = () => {
    setPhase('config')
    setRetryMode(false)
    setGenerating(false)
    setGenError(null)
    setQuestions([])
    setSessionId(null)
    setCurrentIdx(0)
    setScore(0)
    setUserInput('')
    setShowHint(false)
    setSubmitted(false)
  }

  // ── Config phase ──────────────────────────────────────────────────────────
  if (phase === 'config') {
    return (
      <div className="max-w-2xl mx-auto p-6 space-y-6">
        <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back to Notes
        </button>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Quiz Settings</CardTitle>
            <CardDescription className="text-base">
              Generating questions from: <span className="font-semibold text-foreground">{note.title}</span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground leading-relaxed line-clamp-4">
              {note.content}
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Difficulty</label>
                <Select value={difficulty} onValueChange={(v) => setDifficulty(v as 'easy' | 'medium' | 'hard')}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="easy">Easy — fill in blanks</SelectItem>
                    <SelectItem value="medium">Medium — recall facts</SelectItem>
                    <SelectItem value="hard">Hard — explain in depth</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Number of Questions</label>
                <Select value={String(questionCount)} onValueChange={(v) => setQuestionCount(Number(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3">3 questions</SelectItem>
                    <SelectItem value="5">5 questions</SelectItem>
                    <SelectItem value="8">8 questions</SelectItem>
                    <SelectItem value="10">10 questions</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {genError && <p className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">{genError}</p>}

            <Button onClick={startQuiz} disabled={generating} className="w-full h-11 text-base gap-2">
              {generating ? 'Generating quiz…' : 'Start Quiz'}
              {!generating && <ChevronRight className="h-5 w-5" />}
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Quiz phase ────────────────────────────────────────────────────────────
  if (phase === 'quiz' && questions.length > 0) {
    const current = questions[currentIdx]
    const isLast = currentIdx === questions.length - 1
    const progress = ((currentIdx + (submitted ? 1 : 0)) / questions.length) * 100

    return (
      <div className="max-w-2xl mx-auto p-6 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-4 w-4" />
            Exit Quiz
          </button>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {retryMode && <Badge variant="outline" className="text-xs">Retry Mode</Badge>}
            <span>Question {currentIdx + 1} of {questions.length}</span>
            <span className="font-semibold text-foreground">Score: {score}/{currentIdx + (submitted ? 1 : 0)}</span>
          </div>
        </div>

        <Progress value={progress} className="h-1.5" />

        {/* Question card */}
        <Card className="shadow-md">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-3">
              <CardTitle className="text-lg font-semibold leading-snug">{current.question_text}</CardTitle>
              <Badge variant="secondary" className="shrink-0 text-xs">{difficulty}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Answer input */}
            <div>
              <Textarea
                placeholder="Type your answer here…"
                value={userInput}
                onChange={e => setUserInput(e.target.value)}
                disabled={submitted}
                rows={3}
                className="resize-none text-sm"
                onKeyDown={e => { if (e.key === 'Enter' && e.ctrlKey) submitAnswer() }}
              />
              <p className="text-xs text-muted-foreground mt-1">Ctrl+Enter to submit</p>
            </div>

            {/* Hint */}
            {!submitted && current.hint && (
              <div>
                {showHint ? (
                  <div className="flex gap-2 items-start rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 p-3">
                    <Lightbulb className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-sm text-amber-800 dark:text-amber-300">{current.hint}</p>
                  </div>
                ) : (
                  <button
                    className="text-sm text-muted-foreground hover:text-amber-600 flex items-center gap-1.5 transition-colors"
                    onClick={() => setShowHint(true)}
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    Show hint
                  </button>
                )}
              </div>
            )}

            {/* Feedback */}
            {submitted && current.feedback && (
              <div className={`flex gap-3 items-start rounded-lg p-3 border ${
                current.isCorrect
                  ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800/50'
                  : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800/50'
              }`}>
                {current.isCorrect
                  ? <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400 shrink-0 mt-0.5" />
                  : <XCircle className="h-5 w-5 text-red-500 dark:text-red-400 shrink-0 mt-0.5" />
                }
                <div>
                  <p className={`text-sm font-semibold ${current.isCorrect ? 'text-green-800 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
                    {current.isCorrect ? 'Correct!' : 'Not quite'}
                  </p>
                  <p className={`text-sm mt-0.5 ${current.isCorrect ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                    {current.feedback}
                  </p>
                </div>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-2">
              {!submitted ? (
                <Button onClick={submitAnswer} disabled={!userInput.trim()} className="flex-1 gap-2">
                  Submit Answer
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button onClick={nextQuestion} className="flex-1 gap-2">
                  {isLast ? 'Finish Quiz' : 'Next Question'}
                  <ChevronRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Progress dots */}
        <div className="flex justify-center gap-1.5">
          {questions.map((q, i) => (
            <div
              key={i}
              className={`h-2 rounded-full transition-all duration-300 ${
                i < currentIdx
                  ? q.isCorrect ? 'w-2 bg-green-500' : 'w-2 bg-red-400'
                  : i === currentIdx
                  ? 'w-6 bg-primary'
                  : 'w-2 bg-muted'
              }`}
            />
          ))}
        </div>
      </div>
    )
  }

  // ── Results phase ─────────────────────────────────────────────────────────
  if (phase === 'results') {
    const pct = Math.round((score / questions.length) * 100)
    const missed = questions.filter(q => !q.isCorrect)
    const grade = pct >= 90 ? 'A' : pct >= 80 ? 'B' : pct >= 70 ? 'C' : pct >= 60 ? 'D' : 'F'
    const gradeColor =
      grade === 'A' ? 'text-green-600 dark:text-green-400'
      : grade === 'B' ? 'text-blue-600 dark:text-blue-400'
      : grade === 'C' ? 'text-amber-600 dark:text-amber-400'
      : 'text-red-600 dark:text-red-400'

    return (
      <div className="max-w-2xl mx-auto p-6 space-y-6">
        {/* Score card */}
        <Card className="text-center shadow-lg">
          <CardContent className="pt-8 pb-6 space-y-4">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-muted">
              <Trophy className={`h-10 w-10 ${score === questions.length ? 'text-amber-500' : 'text-muted-foreground'}`} />
            </div>
            <div>
              <p className="text-5xl font-black tracking-tight">
                <span className={gradeColor}>{grade}</span>
              </p>
              <p className="text-2xl font-bold text-foreground mt-1">{score} / {questions.length}</p>
              <p className="text-muted-foreground text-sm mt-1">{pct}% correct</p>
            </div>
            <p className="text-muted-foreground">
              {pct === 100 ? 'Perfect score! Excellent work.' : pct >= 70 ? 'Good job! Review the ones you missed.' : 'Keep studying — practice makes perfect.'}
            </p>
          </CardContent>
        </Card>

        {/* Question breakdown */}
        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Review All Answers</h3>
          {questions.map((q, i) => (
            <Card key={q.id} className={`border-l-4 ${q.isCorrect ? 'border-l-green-500' : 'border-l-red-400'}`}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-start gap-2">
                  {q.isCorrect
                    ? <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400 mt-0.5 shrink-0" />
                    : <XCircle className="h-4 w-4 text-red-500 dark:text-red-400 mt-0.5 shrink-0" />
                  }
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{i + 1}. {q.question_text}</p>
                    <p className="text-xs text-muted-foreground mt-1">Your answer: <span className="text-foreground italic">&quot;{q.userAnswer}&quot;</span></p>
                    {!q.isCorrect && (
                      <p className="text-xs text-green-700 dark:text-green-400 mt-0.5">Correct: <span className="font-medium">&quot;{q.answer_key}&quot;</span></p>
                    )}
                    {q.feedback && (
                      <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{q.feedback}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 flex-wrap">
          <Button onClick={resetAll} variant="outline" className="gap-2">
            <RotateCcw className="h-4 w-4" />
            New Quiz
          </Button>
          {missed.length > 0 && (
            <Button onClick={startRetry} className="gap-2">
              Retry {missed.length} Missed Question{missed.length > 1 ? 's' : ''}
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
          <Button variant="outline" onClick={onBack} className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Notes
          </Button>
        </div>
      </div>
    )
  }

  return null
}

export default QuizPage
