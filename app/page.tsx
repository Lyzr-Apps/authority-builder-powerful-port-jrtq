'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import {
  RiDashboardLine,
  RiEditLine,
  RiDraftLine,
  RiHistoryLine,
  RiTwitterXLine,
  RiCheckLine,
  RiCloseLine,
  RiDeleteBinLine,
  RiEditBoxLine,
  RiSearchLine,
  RiLoader4Line,
  RiArrowRightLine,
  RiAlertLine,
  RiCalendarLine,
  RiTimeLine,
  RiExternalLinkLine,
  RiFilterLine,
  RiRefreshLine,
  RiSendPlaneLine,
  RiShieldCheckLine,
  RiFileTextLine,
  RiHashtag,
  RiQuestionLine,
} from 'react-icons/ri'

// ── Agent IDs ──────────────────────────────────────────────────────────
const CONTENT_COORDINATOR_ID = '69996246a63b170a3b817125'
const TWITTER_PUBLISHER_ID = '69996230a63b170a3b81711d'

// ── Types ──────────────────────────────────────────────────────────────
interface DraftPost {
  id: string
  post_text: string
  content_type: string
  character_count: number
  hashtags: string[]
  compliance_check: boolean
  source_reference: string
  thread_posts: string[]
  created_at: string
  selected: boolean
  editing: boolean
}

interface PublishedPost {
  id: string
  post_text: string
  content_type: string
  post_url: string
  post_id: string
  published_at: string
}

type Screen = 'dashboard' | 'generate' | 'drafts' | 'history'
type ContentType = 'ircc_update' | 'myth_reality' | 'deadline_reminder' | 'educational_thread'

// ── Helpers ────────────────────────────────────────────────────────────
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

function contentTypeLabel(t: string): string {
  const map: Record<string, string> = {
    ircc_update: 'IRCC Update',
    myth_reality: 'Myth vs Reality',
    deadline_reminder: 'Deadline Reminder',
    educational_thread: 'Educational Thread',
  }
  return map[t] ?? t
}

function contentTypeBadgeClasses(t: string): string {
  const map: Record<string, string> = {
    ircc_update: 'bg-blue-50 text-blue-800 border border-blue-200',
    myth_reality: 'bg-red-50 text-red-800 border border-red-200',
    deadline_reminder: 'bg-amber-50 text-amber-800 border border-amber-200',
    educational_thread: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  }
  return map[t] ?? 'bg-gray-50 text-gray-800 border border-gray-200'
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return iso
  }
}

function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso)
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

// ── Markdown renderer ──────────────────────────────────────────────────
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ── Sample data ────────────────────────────────────────────────────────
function getSampleDrafts(): DraftPost[] {
  return [
    {
      id: 'sample-1',
      post_text:
        'NEW: IRCC Express Entry draw issued 4,500 ITAs with a CRS cutoff of 520. This is a 5-point drop from the previous draw.\n\nWhat this means for your profile:\n- If your CRS score is 520+, check your account\n- Next draw expected in 2 weeks\n\n#ExpressEntry #CanadaImmigration',
      content_type: 'ircc_update',
      character_count: 263,
      hashtags: ['#ExpressEntry', '#CanadaImmigration'],
      compliance_check: true,
      source_reference: 'IRCC Official Website',
      thread_posts: [],
      created_at: '2026-02-21T10:00:00Z',
      selected: false,
      editing: false,
    },
    {
      id: 'sample-2',
      post_text:
        'MYTH: "Express Entry is closed and no more draws are happening."\n\nREALITY: Express Entry draws continue regularly. IRCC conducted 23 draws in 2025 alone, inviting over 110,000 candidates.\n\nAlways verify with official sources.\n\n#ImmigrationMyths #CanadaFacts',
      content_type: 'myth_reality',
      character_count: 248,
      hashtags: ['#ImmigrationMyths', '#CanadaFacts'],
      compliance_check: true,
      source_reference: 'IRCC Draw Statistics',
      thread_posts: [],
      created_at: '2026-02-21T09:30:00Z',
      selected: false,
      editing: false,
    },
    {
      id: 'sample-3',
      post_text:
        'REMINDER: PGWP application deadline approaching.\n\nIf you graduated after Sept 2025, you must submit your Post-Graduation Work Permit application within 180 days.\n\nDeadline for many: March 15, 2026\n\nDo not miss this window.\n\n#PGWP #StudyInCanada',
      content_type: 'deadline_reminder',
      character_count: 241,
      hashtags: ['#PGWP', '#StudyInCanada'],
      compliance_check: true,
      source_reference: 'IRCC PGWP Guidelines',
      thread_posts: [],
      created_at: '2026-02-20T14:00:00Z',
      selected: false,
      editing: false,
    },
    {
      id: 'sample-4',
      post_text:
        'THREAD: Understanding Canada\'s Provincial Nominee Programs (PNP)\n\nPNPs are one of the most accessible pathways to permanent residency. Here\'s what you need to know:\n\n1/5',
      content_type: 'educational_thread',
      character_count: 178,
      hashtags: ['#PNP', '#CanadaPR', '#ImmigrationEducation'],
      compliance_check: true,
      source_reference: 'Various Provincial Immigration Websites',
      thread_posts: [
        '2/5 Each province has its own PNP with unique streams. Ontario (OINP), BC (BCPNP), Alberta (AAIP) are the most popular. Requirements vary significantly.',
        '3/5 Most PNPs have Express Entry-aligned streams. Getting a provincial nomination adds 600 CRS points to your profile, virtually guaranteeing an ITA.',
        '4/5 Key requirements often include: job offer in the province, relevant work experience, language proficiency (CLB 5-7 depending on stream).',
        '5/5 Processing times: 1-6 months for nomination, then 6-12 months for PR. Plan accordingly. Consult an RCIC for personalized guidance.',
      ],
      created_at: '2026-02-19T11:00:00Z',
      selected: false,
      editing: false,
    },
  ]
}

function getSamplePublished(): PublishedPost[] {
  return [
    {
      id: 'pub-1',
      post_text:
        'UPDATE: Canada welcomed 471,550 new permanent residents in 2025, exceeding the 465,000 target.\n\n#CanadaImmigration #NewCanadians',
      content_type: 'ircc_update',
      post_url: 'https://x.com/DrawImmigration/status/1234567890',
      post_id: '1234567890',
      published_at: '2026-02-18T16:00:00Z',
    },
    {
      id: 'pub-2',
      post_text:
        'MYTH: "You need a job offer to immigrate to Canada."\n\nREALITY: Many pathways like Express Entry (CEC, FSW) do not require a job offer. Your CRS score is based on age, education, language, and experience.\n\n#ImmigrationMyths',
      content_type: 'myth_reality',
      post_url: 'https://x.com/DrawImmigration/status/1234567891',
      post_id: '1234567891',
      published_at: '2026-02-17T12:00:00Z',
    },
  ]
}

// ── ErrorBoundary ──────────────────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-none text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ── Badge component ────────────────────────────────────────────────────
function ContentBadge({ type }: { type: string }) {
  return (
    <span
      className={`inline-flex items-center px-3 py-1 text-xs font-medium uppercase tracking-wider rounded-none ${contentTypeBadgeClasses(type)}`}
    >
      {contentTypeLabel(type)}
    </span>
  )
}

// ── Sidebar ────────────────────────────────────────────────────────────
function Sidebar({
  currentScreen,
  onNavigate,
  isProcessing,
  activeAgentId,
}: {
  currentScreen: Screen
  onNavigate: (s: Screen) => void
  isProcessing: boolean
  activeAgentId: string | null
}) {
  const navItems: { screen: Screen; icon: React.ReactNode; label: string }[] = [
    { screen: 'dashboard', icon: <RiDashboardLine className="w-5 h-5" />, label: 'Dashboard' },
    { screen: 'generate', icon: <RiEditLine className="w-5 h-5" />, label: 'Generate' },
    { screen: 'drafts', icon: <RiDraftLine className="w-5 h-5" />, label: 'Drafts' },
    { screen: 'history', icon: <RiHistoryLine className="w-5 h-5" />, label: 'Published' },
  ]

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-card border-r border-border flex flex-col z-20">
      {/* Brand */}
      <div className="p-6 border-b border-border">
        <h1 className="font-serif font-bold text-lg tracking-tight text-foreground leading-tight">
          Draw Immigration
        </h1>
        <p className="font-serif text-xs text-muted-foreground tracking-tight mt-0.5">Consulting</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4">
        {navItems.map((item) => (
          <button
            key={item.screen}
            onClick={() => onNavigate(item.screen)}
            className={`w-full flex items-center gap-3 px-6 py-3 text-sm font-medium tracking-tight transition-colors ${
              currentScreen === item.screen
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      {/* Agent Status */}
      <div className="p-6 border-t border-border">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-3">
          Agent Status
        </p>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                isProcessing && activeAgentId === CONTENT_COORDINATOR_ID
                  ? 'bg-amber-500 animate-pulse'
                  : 'bg-emerald-500'
              }`}
            />
            <span className="text-xs text-foreground">Content Coordinator</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                isProcessing && activeAgentId === TWITTER_PUBLISHER_ID
                  ? 'bg-amber-500 animate-pulse'
                  : 'bg-emerald-500'
              }`}
            />
            <span className="text-xs text-foreground">Twitter Publisher</span>
          </div>
        </div>
        {isProcessing && (
          <div className="mt-3 flex items-center gap-2">
            <RiLoader4Line className="w-3 h-3 animate-spin text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Processing...</span>
          </div>
        )}
      </div>
    </aside>
  )
}

// ── Dashboard Screen ───────────────────────────────────────────────────
function DashboardScreen({
  drafts,
  published,
  onNavigate,
  onDeleteDraft,
}: {
  drafts: DraftPost[]
  published: PublishedPost[]
  onNavigate: (s: Screen) => void
  onDeleteDraft: (id: string) => void
}) {
  const now = new Date()
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  const publishedThisWeek = published.filter((p) => {
    try {
      return new Date(p.published_at) >= weekAgo
    } catch {
      return false
    }
  })
  const contentTypes = new Set(
    [...drafts.map((d) => d.content_type), ...published.map((p) => p.content_type)].filter(Boolean)
  )

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h2 className="font-serif font-bold text-2xl tracking-tight text-foreground">Dashboard</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Social media content pipeline for Canadian immigration updates
          </p>
        </div>
        <button
          onClick={() => onNavigate('generate')}
          className="flex items-center gap-2 bg-primary text-primary-foreground rounded-none px-6 py-3 text-sm font-medium tracking-tight hover:opacity-90 transition-opacity"
        >
          <RiEditLine className="w-4 h-4" />
          Generate Content
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-card border border-border rounded-none p-6">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Drafts Pending
          </p>
          <p className="font-serif font-bold text-3xl tracking-tight text-foreground mt-2">
            {drafts.length}
          </p>
        </div>
        <div className="bg-card border border-border rounded-none p-6">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Published This Week
          </p>
          <p className="font-serif font-bold text-3xl tracking-tight text-foreground mt-2">
            {publishedThisWeek.length}
          </p>
        </div>
        <div className="bg-card border border-border rounded-none p-6">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Content Types
          </p>
          <p className="font-serif font-bold text-3xl tracking-tight text-foreground mt-2">
            {contentTypes.size}
          </p>
        </div>
      </div>

      {/* Two columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Drafts */}
        <div className="bg-card border border-border rounded-none">
          <div className="flex items-center justify-between p-6 border-b border-border">
            <h3 className="font-serif font-bold text-base tracking-tight">Recent Drafts</h3>
            {drafts.length > 0 && (
              <button
                onClick={() => onNavigate('drafts')}
                className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
              >
                View all <RiArrowRightLine className="w-3 h-3" />
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {drafts.length === 0 ? (
              <div className="p-8 text-center">
                <RiFileTextLine className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">
                  No drafts yet. Generate your first batch of immigration content.
                </p>
              </div>
            ) : (
              drafts.slice(0, 5).map((draft) => (
                <div
                  key={draft.id}
                  className="p-4 border-b border-border last:border-b-0 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <ContentBadge type={draft.content_type} />
                      <p className="text-sm text-foreground mt-2 line-clamp-2">
                        {draft.post_text}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1 font-mono">
                        {draft.character_count} chars
                      </p>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        onClick={() => onNavigate('drafts')}
                        className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"
                        title="Review"
                      >
                        <RiEditBoxLine className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeleteDraft(draft.id)}
                        className="p-1.5 text-muted-foreground hover:text-red-600 transition-colors"
                        title="Delete"
                      >
                        <RiDeleteBinLine className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Published Feed */}
        <div className="bg-card border border-border rounded-none">
          <div className="flex items-center justify-between p-6 border-b border-border">
            <h3 className="font-serif font-bold text-base tracking-tight">Published Feed</h3>
            {published.length > 0 && (
              <button
                onClick={() => onNavigate('history')}
                className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
              >
                View all <RiArrowRightLine className="w-3 h-3" />
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {published.length === 0 ? (
              <div className="p-8 text-center">
                <RiTwitterXLine className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">
                  No posts published yet. Generate, review, and publish your first post.
                </p>
              </div>
            ) : (
              published.slice(0, 5).map((post) => (
                <div
                  key={post.id}
                  className="p-4 border-b border-border last:border-b-0"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <ContentBadge type={post.content_type} />
                      <p className="text-sm text-foreground mt-2 line-clamp-2">{post.post_text}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDate(post.published_at)}
                      </p>
                    </div>
                    {post.post_url && (
                      <a
                        href={post.post_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 text-muted-foreground hover:text-foreground transition-colors flex-shrink-0"
                        title="View on X"
                      >
                        <RiExternalLinkLine className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Generate Screen ────────────────────────────────────────────────────
function GenerateScreen({
  isLoading,
  error,
  researchSummary,
  onGenerate,
}: {
  isLoading: boolean
  error: string | null
  researchSummary: string | null
  onGenerate: (mode: 'auto' | 'manual', contentType: ContentType, formData: Record<string, string>) => void
}) {
  const [selectedType, setSelectedType] = useState<ContentType>('ircc_update')
  const [formData, setFormData] = useState<Record<string, string>>({
    topic: '',
    myth: '',
    reality: '',
    eventName: '',
    deadlineDate: '',
    details: '',
    threadTopic: '',
  })

  const contentTypes: { type: ContentType; label: string; icon: React.ReactNode }[] = [
    { type: 'ircc_update', label: 'IRCC Update', icon: <RiFileTextLine className="w-4 h-4" /> },
    { type: 'myth_reality', label: 'Myth vs Reality', icon: <RiQuestionLine className="w-4 h-4" /> },
    { type: 'deadline_reminder', label: 'Deadline Reminder', icon: <RiCalendarLine className="w-4 h-4" /> },
    { type: 'educational_thread', label: 'Educational Thread', icon: <RiHashtag className="w-4 h-4" /> },
  ]

  const handleAutoGenerate = () => {
    onGenerate('auto', selectedType, formData)
  }

  const handleManualGenerate = () => {
    onGenerate('manual', selectedType, formData)
  }

  const hasManualInput = (() => {
    switch (selectedType) {
      case 'ircc_update':
        return (formData.topic ?? '').trim().length > 0
      case 'myth_reality':
        return (formData.myth ?? '').trim().length > 0
      case 'deadline_reminder':
        return (formData.eventName ?? '').trim().length > 0
      case 'educational_thread':
        return (formData.threadTopic ?? '').trim().length > 0
      default:
        return false
    }
  })()

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="font-serif font-bold text-2xl tracking-tight text-foreground">
          Generate Content
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Create compliant social media posts for X (Twitter) about Canadian immigration
        </p>
      </div>

      {/* Error message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-none p-4 flex items-start gap-3">
          <RiAlertLine className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm text-red-800 font-medium">Generation Failed</p>
            <p className="text-sm text-red-700 mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Content Type Tabs */}
      <div className="bg-card border border-border rounded-none">
        <div className="flex border-b border-border">
          {contentTypes.map((ct) => (
            <button
              key={ct.type}
              onClick={() => setSelectedType(ct.type)}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium tracking-tight transition-colors border-b-2 ${
                selectedType === ct.type
                  ? 'border-foreground text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {ct.icon}
              <span className="hidden sm:inline">{ct.label}</span>
            </button>
          ))}
        </div>

        <div className="p-6 space-y-6">
          {/* Dynamic form by type */}
          {selectedType === 'ircc_update' && (
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Policy Topic / Details
              </label>
              <textarea
                className="w-full bg-background border border-input rounded-none px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                rows={4}
                placeholder="e.g., Latest Express Entry draw results, new study permit policy changes, PNP updates..."
                value={formData.topic ?? ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, topic: e.target.value }))}
                disabled={isLoading}
              />
            </div>
          )}

          {selectedType === 'myth_reality' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Myth Statement
                </label>
                <input
                  type="text"
                  className="w-full bg-background border border-input rounded-none px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  placeholder='e.g., "You need a job offer to immigrate to Canada"'
                  value={formData.myth ?? ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, myth: e.target.value }))}
                  disabled={isLoading}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Reality to Address
                </label>
                <input
                  type="text"
                  className="w-full bg-background border border-input rounded-none px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  placeholder="e.g., Many pathways like Express Entry do not require a job offer..."
                  value={formData.reality ?? ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, reality: e.target.value }))}
                  disabled={isLoading}
                />
              </div>
            </div>
          )}

          {selectedType === 'deadline_reminder' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Event Name</label>
                <input
                  type="text"
                  className="w-full bg-background border border-input rounded-none px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  placeholder="e.g., PGWP Application Deadline"
                  value={formData.eventName ?? ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, eventName: e.target.value }))}
                  disabled={isLoading}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Deadline Date
                </label>
                <input
                  type="date"
                  className="w-full bg-background border border-input rounded-none px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  value={formData.deadlineDate ?? ''}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, deadlineDate: e.target.value }))
                  }
                  disabled={isLoading}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Details</label>
                <textarea
                  className="w-full bg-background border border-input rounded-none px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                  rows={3}
                  placeholder="Additional details about this deadline..."
                  value={formData.details ?? ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, details: e.target.value }))}
                  disabled={isLoading}
                />
              </div>
            </div>
          )}

          {selectedType === 'educational_thread' && (
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Topic / Theme
              </label>
              <textarea
                className="w-full bg-background border border-input rounded-none px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                rows={4}
                placeholder="e.g., Understanding Provincial Nominee Programs, How CRS scores work, Study permit to PR pathway..."
                value={formData.threadTopic ?? ''}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, threadTopic: e.target.value }))
                }
                disabled={isLoading}
              />
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center gap-4 pt-2">
            <button
              onClick={handleAutoGenerate}
              disabled={isLoading}
              className="flex items-center gap-2 bg-primary text-primary-foreground rounded-none px-6 py-3 text-sm font-medium tracking-tight hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {isLoading ? (
                <RiLoader4Line className="w-4 h-4 animate-spin" />
              ) : (
                <RiSearchLine className="w-4 h-4" />
              )}
              {isLoading ? 'Researching & Writing...' : 'Auto-Research & Generate'}
            </button>
            <button
              onClick={handleManualGenerate}
              disabled={isLoading || !hasManualInput}
              className="flex items-center gap-2 bg-secondary text-secondary-foreground rounded-none border border-border px-6 py-3 text-sm font-medium tracking-tight hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {isLoading ? (
                <RiLoader4Line className="w-4 h-4 animate-spin" />
              ) : (
                <RiSendPlaneLine className="w-4 h-4" />
              )}
              Generate from Input
            </button>
          </div>
        </div>
      </div>

      {/* Research Summary (shown after generation) */}
      {researchSummary && (
        <div className="bg-card border border-border rounded-none p-6">
          <h3 className="font-serif font-bold text-base tracking-tight mb-3">Research Summary</h3>
          <div className="text-sm text-muted-foreground">{renderMarkdown(researchSummary)}</div>
        </div>
      )}
    </div>
  )
}

// ── Drafts / Review Screen ─────────────────────────────────────────────
function DraftsScreen({
  drafts,
  isPublishing,
  publishProgress,
  publishError,
  onUpdateDraft,
  onDeleteDraft,
  onToggleSelect,
  onSelectAll,
  onPublishSelected,
}: {
  drafts: DraftPost[]
  isPublishing: boolean
  publishProgress: { total: number; done: number; current: string } | null
  publishError: string | null
  onUpdateDraft: (id: string, updates: Partial<DraftPost>) => void
  onDeleteDraft: (id: string) => void
  onToggleSelect: (id: string) => void
  onSelectAll: (selected: boolean) => void
  onPublishSelected: () => void
}) {
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const selectedCount = drafts.filter((d) => d.selected).length
  const allSelected = drafts.length > 0 && drafts.every((d) => d.selected)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h2 className="font-serif font-bold text-2xl tracking-tight text-foreground">
            Review & Approve
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Review generated drafts, edit content, and approve for publishing to X
          </p>
        </div>
        <div className="flex items-center gap-3">
          {drafts.length > 0 && (
            <button
              onClick={() => onSelectAll(!allSelected)}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors border border-border rounded-none px-3 py-2"
            >
              {allSelected ? 'Deselect All' : 'Select All'}
            </button>
          )}
          <button
            onClick={() => setShowConfirmModal(true)}
            disabled={selectedCount === 0 || isPublishing}
            className="flex items-center gap-2 bg-primary text-primary-foreground rounded-none px-6 py-3 text-sm font-medium tracking-tight hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            <RiTwitterXLine className="w-4 h-4" />
            Approve & Publish ({selectedCount})
          </button>
        </div>
      </div>

      {/* Publish error */}
      {publishError && (
        <div className="bg-red-50 border border-red-200 rounded-none p-4 flex items-start gap-3">
          <RiAlertLine className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-800">{publishError}</p>
        </div>
      )}

      {/* Publishing progress */}
      {isPublishing && publishProgress && (
        <div className="bg-card border border-border rounded-none p-4">
          <div className="flex items-center gap-3">
            <RiLoader4Line className="w-5 h-5 animate-spin text-muted-foreground" />
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">
                Publishing {publishProgress.done} of {publishProgress.total}...
              </p>
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                {publishProgress.current}
              </p>
            </div>
          </div>
          <div className="mt-3 w-full bg-muted rounded-none h-1.5">
            <div
              className="bg-foreground h-1.5 rounded-none transition-all duration-300"
              style={{
                width: `${publishProgress.total > 0 ? (publishProgress.done / publishProgress.total) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Draft cards */}
      {drafts.length === 0 ? (
        <div className="bg-card border border-border rounded-none p-12 text-center">
          <RiDraftLine className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
          <p className="text-sm text-muted-foreground">
            No drafts to review. Head to the Generate screen to create content.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {drafts.map((draft) => (
            <DraftCard
              key={draft.id}
              draft={draft}
              onUpdate={onUpdateDraft}
              onDelete={onDeleteDraft}
              onToggleSelect={onToggleSelect}
            />
          ))}
        </div>
      )}

      {/* Confirm modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-none p-8 max-w-md w-full mx-4">
            <h3 className="font-serif font-bold text-lg tracking-tight text-foreground">
              Confirm Publication
            </h3>
            <p className="text-sm text-muted-foreground mt-3">
              You are about to publish <strong className="text-foreground">{selectedCount}</strong>{' '}
              {selectedCount === 1 ? 'post' : 'posts'} to X (Twitter). This action cannot be undone.
            </p>
            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={() => {
                  setShowConfirmModal(false)
                  onPublishSelected()
                }}
                className="flex-1 bg-primary text-primary-foreground rounded-none px-6 py-3 text-sm font-medium tracking-tight hover:opacity-90 transition-opacity"
              >
                Publish Now
              </button>
              <button
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 bg-secondary text-secondary-foreground rounded-none border border-border px-6 py-3 text-sm font-medium tracking-tight hover:opacity-90 transition-opacity"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Draft Card ─────────────────────────────────────────────────────────
function DraftCard({
  draft,
  onUpdate,
  onDelete,
  onToggleSelect,
}: {
  draft: DraftPost
  onUpdate: (id: string, updates: Partial<DraftPost>) => void
  onDelete: (id: string) => void
  onToggleSelect: (id: string) => void
}) {
  const [editText, setEditText] = useState(draft.post_text)
  const [showThread, setShowThread] = useState(false)
  const charCount = editText.length
  const isOverLimit = charCount > 280

  const handleSaveEdit = () => {
    onUpdate(draft.id, {
      post_text: editText,
      character_count: editText.length,
      editing: false,
    })
  }

  const handleCancelEdit = () => {
    setEditText(draft.post_text)
    onUpdate(draft.id, { editing: false })
  }

  const threadPosts = Array.isArray(draft.thread_posts) ? draft.thread_posts : []
  const hashtags = Array.isArray(draft.hashtags) ? draft.hashtags : []

  return (
    <div
      className={`bg-card border rounded-none p-6 transition-colors ${
        draft.selected ? 'border-foreground' : 'border-border'
      }`}
    >
      {/* Top row */}
      <div className="flex items-start gap-4">
        {/* Checkbox */}
        <button
          onClick={() => onToggleSelect(draft.id)}
          className={`w-5 h-5 border rounded-none flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors ${
            draft.selected
              ? 'bg-primary border-primary text-primary-foreground'
              : 'border-border hover:border-foreground'
          }`}
        >
          {draft.selected && <RiCheckLine className="w-3 h-3" />}
        </button>

        <div className="flex-1 min-w-0">
          {/* Badge and meta */}
          <div className="flex items-center gap-3 flex-wrap">
            <ContentBadge type={draft.content_type} />
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              {draft.compliance_check ? (
                <RiShieldCheckLine className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <RiAlertLine className="w-3.5 h-3.5 text-red-500" />
              )}
              {draft.compliance_check ? 'Compliant' : 'Review Needed'}
            </span>
            {draft.source_reference && (
              <span className="text-xs text-muted-foreground">
                Source: {draft.source_reference}
              </span>
            )}
          </div>

          {/* Post text */}
          {draft.editing ? (
            <div className="mt-3">
              <textarea
                className="w-full bg-background border border-input rounded-none px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                rows={5}
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
              />
              <div className="flex items-center justify-between mt-2">
                <span
                  className={`text-xs font-mono ${isOverLimit ? 'text-red-600 font-semibold' : 'text-muted-foreground'}`}
                >
                  {charCount}/280
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSaveEdit}
                    className="text-xs bg-primary text-primary-foreground rounded-none px-3 py-1.5 font-medium hover:opacity-90 transition-opacity"
                  >
                    Save
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="text-xs bg-secondary text-secondary-foreground rounded-none border border-border px-3 py-1.5 font-medium hover:opacity-90 transition-opacity"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-3">
              <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                {draft.post_text}
              </p>
              <div className="flex items-center justify-between mt-2">
                <span
                  className={`text-xs font-mono ${draft.character_count > 280 ? 'text-red-600 font-semibold' : 'text-muted-foreground'}`}
                >
                  {draft.character_count}/280
                </span>
              </div>
            </div>
          )}

          {/* Hashtags */}
          {hashtags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {hashtags.map((tag, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-none"
                >
                  <RiHashtag className="w-3 h-3" />
                  {tag.replace('#', '')}
                </span>
              ))}
            </div>
          )}

          {/* Thread posts */}
          {threadPosts.length > 0 && (
            <div className="mt-3">
              <button
                onClick={() => setShowThread(!showThread)}
                className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
              >
                <RiArrowRightLine
                  className={`w-3 h-3 transition-transform ${showThread ? 'rotate-90' : ''}`}
                />
                {threadPosts.length} thread {threadPosts.length === 1 ? 'post' : 'posts'}
              </button>
              {showThread && (
                <div className="mt-2 space-y-2 pl-4 border-l-2 border-border">
                  {threadPosts.map((tp, i) => (
                    <p key={i} className="text-sm text-muted-foreground">
                      {tp}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {!draft.editing && (
            <button
              onClick={() => {
                setEditText(draft.post_text)
                onUpdate(draft.id, { editing: true })
              }}
              className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"
              title="Edit"
            >
              <RiEditBoxLine className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => onDelete(draft.id)}
            className="p-1.5 text-muted-foreground hover:text-red-600 transition-colors"
            title="Delete"
          >
            <RiDeleteBinLine className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

// ── History Screen ─────────────────────────────────────────────────────
function HistoryScreen({ published }: { published: PublishedPost[] }) {
  const [filterType, setFilterType] = useState<string>('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const filtered = published.filter((p) => {
    if (filterType !== 'all' && p.content_type !== filterType) return false
    if (dateFrom) {
      try {
        if (new Date(p.published_at) < new Date(dateFrom)) return false
      } catch {
        /* ignore */
      }
    }
    if (dateTo) {
      try {
        const toDate = new Date(dateTo)
        toDate.setHours(23, 59, 59, 999)
        if (new Date(p.published_at) > toDate) return false
      } catch {
        /* ignore */
      }
    }
    return true
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="font-serif font-bold text-2xl tracking-tight text-foreground">
          Published History
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Track all posts published to X (Twitter)
        </p>
      </div>

      {/* Filter bar */}
      <div className="bg-card border border-border rounded-none p-4 flex flex-wrap items-end gap-4">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wider">
            Content Type
          </label>
          <select
            className="bg-background border border-input rounded-none px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
          >
            <option value="all">All Types</option>
            <option value="ircc_update">IRCC Update</option>
            <option value="myth_reality">Myth vs Reality</option>
            <option value="deadline_reminder">Deadline Reminder</option>
            <option value="educational_thread">Educational Thread</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wider">
            From
          </label>
          <input
            type="date"
            className="bg-background border border-input rounded-none px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wider">
            To
          </label>
          <input
            type="date"
            className="bg-background border border-input rounded-none px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>
        {(filterType !== 'all' || dateFrom || dateTo) && (
          <button
            onClick={() => {
              setFilterType('all')
              setDateFrom('')
              setDateTo('')
            }}
            className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 px-3 py-2 border border-border rounded-none transition-colors"
          >
            <RiRefreshLine className="w-3 h-3" />
            Clear
          </button>
        )}
      </div>

      {/* Published cards */}
      {filtered.length === 0 ? (
        <div className="bg-card border border-border rounded-none p-12 text-center">
          <RiHistoryLine className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
          <p className="text-sm text-muted-foreground">
            {published.length === 0
              ? 'No posts published yet. Generate and approve content to see it here.'
              : 'No posts match your filters.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((post) => (
            <div key={post.id} className="bg-card border border-border rounded-none p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <ContentBadge type={post.content_type} />
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <RiTimeLine className="w-3 h-3" />
                      {formatDateTime(post.published_at)}
                    </span>
                  </div>
                  <p className="text-sm text-foreground mt-3 whitespace-pre-wrap leading-relaxed">
                    {post.post_text}
                  </p>
                  {post.post_id && (
                    <p className="text-xs text-muted-foreground mt-2 font-mono">
                      Post ID: {post.post_id}
                    </p>
                  )}
                </div>
                {post.post_url && (
                  <a
                    href={post.post_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 bg-secondary text-secondary-foreground rounded-none border border-border px-4 py-2 text-xs font-medium tracking-tight hover:opacity-90 transition-opacity flex-shrink-0"
                  >
                    <RiExternalLinkLine className="w-3.5 h-3.5" />
                    View on X
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Main Page Component ────────────────────────────────────────────────
export default function Page() {
  // ── State ────────────────────────────────────────────────────────────
  const [currentScreen, setCurrentScreen] = useState<Screen>('dashboard')
  const [drafts, setDrafts] = useState<DraftPost[]>([])
  const [published, setPublished] = useState<PublishedPost[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [generateError, setGenerateError] = useState<string | null>(null)
  const [researchSummary, setResearchSummary] = useState<string | null>(null)
  const [isPublishing, setIsPublishing] = useState(false)
  const [publishProgress, setPublishProgress] = useState<{
    total: number
    done: number
    current: string
  } | null>(null)
  const [publishError, setPublishError] = useState<string | null>(null)
  const [sampleData, setSampleData] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  // ── Sample data toggle ───────────────────────────────────────────────
  useEffect(() => {
    if (sampleData) {
      setDrafts(getSampleDrafts())
      setPublished(getSamplePublished())
    } else {
      setDrafts([])
      setPublished([])
      setResearchSummary(null)
    }
  }, [sampleData])

  // ── Generate handler ─────────────────────────────────────────────────
  const handleGenerate = useCallback(
    async (
      mode: 'auto' | 'manual',
      contentType: ContentType,
      formData: Record<string, string>
    ) => {
      setIsLoading(true)
      setActiveAgentId(CONTENT_COORDINATOR_ID)
      setGenerateError(null)
      setStatusMessage('Generating content...')

      let message = ''

      if (mode === 'auto') {
        message =
          'Search for the latest Canadian immigration updates from IRCC, Express Entry, PNP, and study permits. Generate compliant social media posts for X (Twitter) including IRCC updates, myth vs reality, deadline reminders, and educational threads.'
      } else {
        switch (contentType) {
          case 'ircc_update':
            message = `Generate an ircc_update post about: ${formData.topic ?? 'latest IRCC policy changes'}. Content type: ircc_update.`
            break
          case 'myth_reality':
            message = `Generate a myth_reality post debunking: "${formData.myth ?? 'common immigration myth'}". The reality to address: ${formData.reality ?? 'factual correction'}. Content type: myth_reality.`
            break
          case 'deadline_reminder':
            message = `Generate a deadline_reminder post about: ${formData.eventName ?? 'upcoming deadline'}${formData.deadlineDate ? `, deadline date: ${formData.deadlineDate}` : ''}. Details: ${formData.details ?? 'important deadline information'}. Content type: deadline_reminder.`
            break
          case 'educational_thread':
            message = `Generate an educational_thread about: ${formData.threadTopic ?? 'Canadian immigration topic'}. Content type: educational_thread.`
            break
        }
      }

      try {
        const result = await callAIAgent(message, CONTENT_COORDINATOR_ID)

        if (result?.success) {
          let responseData = result?.response?.result

          // Handle string response that may need parsing
          if (typeof responseData === 'string') {
            try {
              responseData = JSON.parse(responseData)
            } catch {
              // If it's plain text, wrap it
              responseData = { research_summary: responseData, draft_posts: [] }
            }
          }

          const draftPosts = Array.isArray(responseData?.draft_posts)
            ? responseData.draft_posts
            : []
          const summary = responseData?.research_summary ?? ''
          const sourcesUsed = Array.isArray(responseData?.sources_used)
            ? responseData.sources_used
            : []
          const complianceStatus = responseData?.compliance_status ?? ''
          const generationMode = responseData?.generation_mode ?? mode

          // Map draft posts
          const newDrafts: DraftPost[] = draftPosts.map(
            (post: Record<string, unknown>) => ({
              id: generateId(),
              post_text: (post?.post_text as string) ?? '',
              content_type: (post?.content_type as string) ?? contentType,
              character_count:
                typeof post?.character_count === 'number'
                  ? post.character_count
                  : ((post?.post_text as string) ?? '').length,
              hashtags: Array.isArray(post?.hashtags) ? (post.hashtags as string[]) : [],
              compliance_check:
                typeof post?.compliance_check === 'boolean' ? post.compliance_check : true,
              source_reference: (post?.source_reference as string) ?? '',
              thread_posts: Array.isArray(post?.thread_posts)
                ? (post.thread_posts as string[])
                : [],
              created_at: new Date().toISOString(),
              selected: false,
              editing: false,
            })
          )

          if (newDrafts.length > 0) {
            setDrafts((prev) => [...newDrafts, ...prev])
            setResearchSummary(
              summary
                ? `${summary}${sourcesUsed.length > 0 ? '\n\n**Sources:** ' + sourcesUsed.join(', ') : ''}${complianceStatus ? '\n\n**Compliance:** ' + complianceStatus : ''}${generationMode ? '\n\n**Mode:** ' + generationMode : ''}`
                : null
            )
            setStatusMessage(`Generated ${newDrafts.length} draft${newDrafts.length !== 1 ? 's' : ''} successfully.`)
            setCurrentScreen('drafts')
          } else {
            // No draft posts found but we got a response - try to display what we got
            const resText =
              result?.response?.message ??
              result?.response?.result?.text ??
              (typeof result?.response?.result === 'string' ? result.response.result : '')
            if (resText) {
              setResearchSummary(resText as string)
              setStatusMessage('Response received. Check the research summary below.')
            } else {
              setGenerateError(
                'No draft posts were returned. The agent may need more specific input. Try providing more details.'
              )
            }
          }
        } else {
          setGenerateError(
            result?.error ?? result?.response?.message ?? 'Agent call failed. Please try again.'
          )
        }
      } catch (err) {
        setGenerateError(
          err instanceof Error ? err.message : 'An unexpected error occurred.'
        )
      } finally {
        setIsLoading(false)
        setActiveAgentId(null)
        setTimeout(() => setStatusMessage(null), 5000)
      }
    },
    []
  )

  // ── Publish handler ──────────────────────────────────────────────────
  const handlePublishSelected = useCallback(async () => {
    const selected = drafts.filter((d) => d.selected)
    if (selected.length === 0) return

    setIsPublishing(true)
    setActiveAgentId(TWITTER_PUBLISHER_ID)
    setPublishError(null)
    setPublishProgress({ total: selected.length, done: 0, current: '' })
    setStatusMessage('Publishing posts...')

    const newPublished: PublishedPost[] = []
    const failedIds: string[] = []

    for (let i = 0; i < selected.length; i++) {
      const draft = selected[i]
      setPublishProgress({
        total: selected.length,
        done: i,
        current: (draft?.post_text ?? '').slice(0, 80) + '...',
      })

      try {
        const message = `Publish this approved post to X (Twitter): ${draft.post_text}`
        const result = await callAIAgent(message, TWITTER_PUBLISHER_ID)

        if (result?.success) {
          let pubData = result?.response?.result

          if (typeof pubData === 'string') {
            try {
              pubData = JSON.parse(pubData)
            } catch {
              pubData = {}
            }
          }

          const publishingStatus = (pubData?.publishing_status as string) ?? ''
          const errorMsg = (pubData?.error_message as string) ?? ''

          if (
            publishingStatus === 'failed' &&
            errorMsg
          ) {
            failedIds.push(draft.id)
          } else {
            newPublished.push({
              id: generateId(),
              post_text: (pubData?.posted_content as string) ?? draft.post_text,
              content_type: draft.content_type,
              post_url: (pubData?.post_url as string) ?? '',
              post_id: (pubData?.post_id as string) ?? '',
              published_at: (pubData?.timestamp as string) ?? new Date().toISOString(),
            })
          }
        } else {
          failedIds.push(draft.id)
        }
      } catch {
        failedIds.push(draft.id)
      }
    }

    // Update state
    const publishedDraftIds = selected
      .filter((d) => !failedIds.includes(d.id))
      .map((d) => d.id)
    setDrafts((prev) => prev.filter((d) => !publishedDraftIds.includes(d.id)))
    setPublished((prev) => [...newPublished, ...prev])

    setPublishProgress({ total: selected.length, done: selected.length, current: 'Complete' })

    if (failedIds.length > 0) {
      setPublishError(
        `${failedIds.length} of ${selected.length} post(s) failed to publish. Failed posts remain in drafts.`
      )
    }

    if (newPublished.length > 0) {
      setStatusMessage(`Published ${newPublished.length} post${newPublished.length !== 1 ? 's' : ''} to X.`)
      setTimeout(() => {
        setCurrentScreen('history')
      }, 1500)
    }

    setIsPublishing(false)
    setActiveAgentId(null)
    setTimeout(() => {
      setPublishProgress(null)
      setStatusMessage(null)
    }, 3000)
  }, [drafts])

  // ── Draft operations ─────────────────────────────────────────────────
  const handleUpdateDraft = useCallback(
    (id: string, updates: Partial<DraftPost>) => {
      setDrafts((prev) =>
        prev.map((d) => (d.id === id ? { ...d, ...updates } : d))
      )
    },
    []
  )

  const handleDeleteDraft = useCallback((id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id))
  }, [])

  const handleToggleSelect = useCallback((id: string) => {
    setDrafts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, selected: !d.selected } : d))
    )
  }, [])

  const handleSelectAll = useCallback((selected: boolean) => {
    setDrafts((prev) => prev.map((d) => ({ ...d, selected })))
  }, [])

  // ── Render ───────────────────────────────────────────────────────────
  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        {/* Sidebar */}
        <Sidebar
          currentScreen={currentScreen}
          onNavigate={setCurrentScreen}
          isProcessing={isLoading || isPublishing}
          activeAgentId={activeAgentId}
        />

        {/* Main content */}
        <main className="ml-64 min-h-screen">
          {/* Top bar */}
          <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border px-8 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {statusMessage && (
                <span className="text-xs bg-muted text-muted-foreground px-3 py-1.5 rounded-none border border-border">
                  {statusMessage}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground">Sample Data</span>
              <button
                onClick={() => setSampleData(!sampleData)}
                className={`relative w-10 h-5 rounded-full transition-colors ${
                  sampleData ? 'bg-foreground' : 'bg-muted'
                }`}
                aria-label="Toggle sample data"
              >
                <span
                  className={`absolute top-0.5 w-4 h-4 bg-background rounded-full transition-transform ${
                    sampleData ? 'left-5' : 'left-0.5'
                  }`}
                />
              </button>
            </div>
          </header>

          {/* Screen content */}
          <div className="p-8">
            {currentScreen === 'dashboard' && (
              <DashboardScreen
                drafts={drafts}
                published={published}
                onNavigate={setCurrentScreen}
                onDeleteDraft={handleDeleteDraft}
              />
            )}
            {currentScreen === 'generate' && (
              <GenerateScreen
                isLoading={isLoading}
                error={generateError}
                researchSummary={researchSummary}
                onGenerate={handleGenerate}
              />
            )}
            {currentScreen === 'drafts' && (
              <DraftsScreen
                drafts={drafts}
                isPublishing={isPublishing}
                publishProgress={publishProgress}
                publishError={publishError}
                onUpdateDraft={handleUpdateDraft}
                onDeleteDraft={handleDeleteDraft}
                onToggleSelect={handleToggleSelect}
                onSelectAll={handleSelectAll}
                onPublishSelected={handlePublishSelected}
              />
            )}
            {currentScreen === 'history' && <HistoryScreen published={published} />}
          </div>

          {/* Agent info footer */}
          <footer className="border-t border-border px-8 py-4 mt-8">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
              Powered by
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-1">
              <span className="text-xs text-muted-foreground">
                <span className="text-foreground font-medium">Content Coordinator</span> &mdash;
                Manager agent (Research + Writer)
              </span>
              <span className="text-xs text-muted-foreground">
                <span className="text-foreground font-medium">Immigration Research Agent</span>{' '}
                &mdash; IRCC data sourcing
              </span>
              <span className="text-xs text-muted-foreground">
                <span className="text-foreground font-medium">Content Writer Agent</span> &mdash;
                Compliant post generation
              </span>
              <span className="text-xs text-muted-foreground">
                <span className="text-foreground font-medium">Twitter Publisher</span> &mdash; X
                (Twitter) posting
              </span>
            </div>
          </footer>
        </main>
      </div>
    </ErrorBoundary>
  )
}
