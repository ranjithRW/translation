import { useMemo, useState } from 'react'
import './App.css'

type TranslateState = 'idle' | 'working' | 'error'

const systemPrompt =
  'You are a precise translator. Convert informal Tanglish/English Tamil into natural Tamil script. Return only the translated Tamil text without quotes or explanations.'

function App() {
  const [source, setSource] = useState(
    'Naa decide panniten, life la evlo struggle varunaalum naa stop aagave maatane. Mistakes vanthalum na atha fix pannitu next step udane potturuven.'
  )
  const [output, setOutput] = useState('')
  const [status, setStatus] = useState<TranslateState>('idle')
  const [error, setError] = useState<string | null>(null)

  const apiKey = import.meta.env.VITE_OPENAI_API_KEY

  const canTranslate = useMemo(
    () => source.trim().length > 0 && status !== 'working',
    [source, status]
  )

  const handleTranslate = async () => {
    if (!apiKey) {
      setError('Add your OpenAI key to .env.local as VITE_OPENAI_API_KEY.')
      setStatus('error')
      return
    }

    if (!source.trim()) return

    setStatus('working')
    setError(null)
    setOutput('')

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.2,
          messages: [
            { role: 'system', content: systemPrompt },
            {
              role: 'user',
              content: `Translate the following into Tamil script. Keep the tone confident but natural.\n\n${source}`,
            },
          ],
        }),
      })

      if (!response.ok) {
        const problem = await response.json().catch(() => null)
        throw new Error(problem?.error?.message || 'Translation failed')
      }

      const data = await response.json()
      const content: string | undefined = data?.choices?.[0]?.message?.content

      if (!content) {
        throw new Error('No translation returned')
      }

      setOutput(content.trim())
      setStatus('idle')
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      setError(message)
      setStatus('error')
    }
  }

  const handleCopy = async () => {
    if (!output) return
    try {
      await navigator.clipboard.writeText(output)
    } catch {
      setError('Unable to copy. Please try manually.')
    }
  }

  const handleClear = () => {
    setSource('')
    setOutput('')
    setError(null)
    setStatus('idle')
  }

  return (
    <div className="page">
      <div className="shell">
        <header className="header">
          <div>
            <p className="eyebrow">AI Translator</p>
            <h1>From Tanglish to Tamil script in one click</h1>
            <p className="lede">
              Paste your lines, hit translate, and get polished Tamil instantly.
              Perfect for captions, statuses, and daily notes.
            </p>
          </div>
          <div className="status-chip">
            <span className={`dot ${status === 'working' ? 'dot-live' : ''}`} />
            {status === 'working' ? 'Working' : 'Ready'}
          </div>
        </header>

        <div className="panel">
          <div className="panel-header">
            <div className="control-group">
              <span className="badge">தமிழ்</span>
              <span className="label">Input</span>
            </div>
            <div className="actions">
              <button className="ghost" onClick={handleClear} disabled={!source && !output}>
                Clear
              </button>
              <button className="primary" onClick={handleTranslate} disabled={!canTranslate}>
                {status === 'working' ? 'Translating…' : 'Translate'}
              </button>
            </div>
          </div>

          <textarea
            className="text-input"
            placeholder="Type or paste your Tanglish / English Tamil here…"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            rows={5}
          />

          <div className="panel-header output-header">
            <div className="control-group">
              <span className="badge badge-ghost">தமிழ்</span>
              <span className="label">Output</span>
            </div>
            <div className="actions">
              <button className="ghost" onClick={handleCopy} disabled={!output}>
                Copy
              </button>
            </div>
          </div>

          <div className={`output ${output ? 'output-filled' : ''}`}>
            {output || 'Translation will appear here.'}
          </div>

          {error && <div className="error">{error}</div>}
          <p className="helper">
            Tip: Keep it conversational; the model polishes the grammar and gives native Tamil
            script.
          </p>
        </div>
      </div>
    </div>
  )
}

export default App
