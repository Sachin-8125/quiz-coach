export type GeneratedQuestion = {
  question_text: string
  answer_key: string
  hint: string
  position: number
}

function extractSentences(text: string): string[] {
  return text
    .split(/[.!?]+/)
    .map(s => s.trim())
    .filter(s => s.length > 20)
}

function extractKeyFacts(text: string): Array<{ subject: string; fact: string; raw: string }> {
  const facts: Array<{ subject: string; fact: string; raw: string }> = []
  const sentences = extractSentences(text)

  for (const sentence of sentences) {
    // "X is Y" or "X are Y"
    const isMatch = sentence.match(/^(.+?)\s+(?:is|are|was|were)\s+(.+)$/i)
    if (isMatch) {
      facts.push({ subject: isMatch[1].trim(), fact: isMatch[2].trim(), raw: sentence })
      continue
    }
    // "X consists of / includes / contains Y"
    const consistsMatch = sentence.match(/^(.+?)\s+(?:consists of|includes|contains|involves|requires)\s+(.+)$/i)
    if (consistsMatch) {
      facts.push({ subject: consistsMatch[1].trim(), fact: consistsMatch[2].trim(), raw: sentence })
      continue
    }
    // "X was / were invented / discovered / created by Y"
    const byMatch = sentence.match(/^(.+?)\s+(?:was|were)\s+(?:invented|discovered|created|developed|founded|established)\s+by\s+(.+)$/i)
    if (byMatch) {
      facts.push({ subject: byMatch[1].trim(), fact: byMatch[2].trim(), raw: sentence })
    }
  }

  return facts
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function generateQuestions(
  noteContent: string,
  count = 5,
  difficulty: 'easy' | 'medium' | 'hard' = 'medium',
): GeneratedQuestion[] {
  const sentences = extractSentences(noteContent)
  const facts = extractKeyFacts(noteContent)
  const questions: GeneratedQuestion[] = []

  // Fact-based questions (best quality)
  for (const fact of shuffle(facts)) {
    if (questions.length >= count) break
    const q = buildFactQuestion(fact, difficulty)
    if (q) questions.push({ ...q, position: questions.length + 1 })
  }

  // Sentence comprehension fill-in if we need more
  for (const sentence of shuffle(sentences)) {
    if (questions.length >= count) break
    const q = buildSentenceQuestion(sentence, difficulty)
    if (q) questions.push({ ...q, position: questions.length + 1 })
  }

  // Summary question if we still need more
  if (questions.length < count) {
    questions.push({
      position: questions.length + 1,
      question_text: 'In your own words, what is the main idea of these notes?',
      answer_key: summarize(noteContent),
      hint: 'Look at the opening sentences of the notes.',
    })
  }

  return questions.slice(0, count)
}

function buildFactQuestion(
  fact: { subject: string; fact: string; raw: string },
  difficulty: 'easy' | 'medium' | 'hard',
): Omit<GeneratedQuestion, 'position'> | null {
  if (difficulty === 'easy') {
    return {
      question_text: `Complete the sentence: "${fact.subject} ___."`,
      answer_key: fact.fact,
      hint: `The answer appears directly in the notes.`,
    }
  }
  if (difficulty === 'medium') {
    return {
      question_text: `According to the notes, what is true about "${fact.subject}"?`,
      answer_key: fact.fact,
      hint: `Find the sentence that starts with "${fact.subject.slice(0, 20)}"`,
    }
  }
  // hard
  return {
    question_text: `Explain in your own words: ${fact.subject} and its significance.`,
    answer_key: fact.raw,
    hint: `Think about what the notes say about "${fact.subject.slice(0, 20)}"`,
  }
}

function buildSentenceQuestion(
  sentence: string,
  difficulty: 'easy' | 'medium' | 'hard',
): Omit<GeneratedQuestion, 'position'> | null {
  const words = sentence.split(' ')
  if (words.length < 5) return null

  if (difficulty === 'easy') {
    // blank out last word
    const answer = words[words.length - 1].replace(/[^a-zA-Z0-9]/g, '')
    if (answer.length < 2) return null
    const stem = words.slice(0, -1).join(' ')
    return {
      question_text: `Fill in the blank: "${stem} ___."`,
      answer_key: answer,
      hint: `The answer is in the notes.`,
    }
  }

  if (difficulty === 'medium') {
    // blank a key word from the middle
    const idx = Math.floor(words.length * 0.5)
    const answer = words[idx].replace(/[^a-zA-Z0-9]/g, '')
    if (answer.length < 3) return null
    const blanked = [...words]
    blanked[idx] = '___'
    return {
      question_text: `Fill in the blank: "${blanked.join(' ')}"`,
      answer_key: answer,
      hint: `Look carefully at the notes for context.`,
    }
  }

  // hard – open recall
  const fragmentLen = Math.min(8, Math.floor(words.length / 2))
  const fragment = words.slice(0, fragmentLen).join(' ')
  return {
    question_text: `What does the following phrase from the notes refer to? "${fragment}…"`,
    answer_key: sentence,
    hint: `Locate this phrase in your notes and read what follows.`,
  }
}

function summarize(text: string): string {
  const sentences = extractSentences(text)
  return sentences.slice(0, 2).join('. ') + '.'
}

export function gradeAnswer(userAnswer: string, answerKey: string): { correct: boolean; feedback: string } {
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim()

  const ua = normalize(userAnswer)
  const ak = normalize(answerKey)

  if (ua === ak) {
    return { correct: true, feedback: 'Correct! That matches the notes exactly.' }
  }

  // Check if user answer contains all key words from the answer key
  const keyWords = ak.split(' ').filter(w => w.length > 4)
  const matchCount = keyWords.filter(w => ua.includes(w)).length
  const ratio = keyWords.length > 0 ? matchCount / keyWords.length : 0

  if (ratio >= 0.7) {
    return {
      correct: true,
      feedback: `Correct! Your answer captures the key idea from the notes.`,
    }
  }

  if (ratio >= 0.4) {
    return {
      correct: false,
      feedback: `Partially correct. The notes say: "${answerKey}". You had some right ideas but missed key details.`,
    }
  }

  return {
    correct: false,
    feedback: `Not quite. According to the notes: "${answerKey}".`,
  }
}