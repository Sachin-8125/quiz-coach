'use client'

import { AuthProvider, useAuth } from '@/contexts/AuthContext'
import { AuthPage } from '@/pages/AuthPage'
import { LandingPage } from '@/pages/LandingPage'
import { Dashboard } from '@/components/Dashboard'
import { useState } from 'react'

type Gate = { mode: 'none' } | { mode: 'auth' }

function AppContent() {
  const { user, loading } = useAuth()
  const [gate, setGate] = useState<Gate>({ mode: 'none' })

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <p className="text-sm text-muted-foreground">Loading…</p>
        </div>
      </div>
    )
  }

  // Signed-in users go straight to the dashboard.
  if (user) return <Dashboard />

  // Visitor asked to sign in / sign up.
  if (gate.mode === 'auth') {
    return (
      <AuthPage
        onBack={() => setGate({ mode: 'none' })}
      />
    )
  }

  // Public landing page — no login required to browse.
  return (
    <LandingPage
      onStart={() => setGate({ mode: 'auth' })}
    />
  )
}

export function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App