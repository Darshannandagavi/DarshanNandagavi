import { useEffect, useMemo, useState } from 'react'
import HeroAppearanceEditor from './HeroAppearanceEditor'

const contactStatuses = ['New', 'Unread', 'Read', 'Replied', 'Important', 'Archived', 'Spam']
const contactCategories = [
  'Job Opportunity',
  'Freelance',
  'Collaboration',
  'General Inquiry',
  'Other',
]

function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleString()
}

function StatCards({ items }) {
  return (
    <div className="insight-stat-grid">
      {items.map(([label, value, detail]) => (
        <article className="insight-stat-card" key={label}>
          <span>{label}</span>
          <strong>{value ?? 0}</strong>
          {detail && <small>{detail}</small>}
        </article>
      ))}
    </div>
  )
}

function MetricGrowth({ metric }) {
  if (metric?.percent === null || metric?.percent === undefined) {
    return <small>Previous period: {metric?.previous ?? 0}</small>
  }
  return (
    <small className={metric.percent >= 0 ? 'insight-growth-up' : 'insight-growth-down'}>
      {metric.percent > 0 ? '+' : ''}{metric.percent}% vs previous
    </small>
  )
}

function DailyTrend({ items = [], metric = 'visitors' }) {
  if (!items.length) return <p className="admin-empty">No activity for this period yet.</p>
  const width = 720
  const height = 190
  const values = items.map((item) => item[metric] || 0)
  const max = Math.max(1, ...values)
  const points = values.map((value, index) => {
    const x = items.length === 1 ? width / 2 : 12 + (index * (width - 24)) / (items.length - 1)
    const y = height - 18 - (value / max) * (height - 36)
    return `${x},${y}`
  })

  return (
    <div className="insight-chart-wrap">
      <svg className="insight-line-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${metric} trend`}>
        <line x1="0" x2={width} y1={height - 18} y2={height - 18} />
        <polyline points={points.join(' ')} />
        {items.map((item, index) => {
          const [cx, cy] = points[index].split(',')
          return (
            <circle key={item.date} cx={cx} cy={cy} r="3.5">
              <title>{item.date}: {item[metric] || 0} {metric.replace(/([A-Z])/g, ' $1').toLowerCase()}</title>
            </circle>
          )
        })}
      </svg>
      <div className="insight-chart-labels">
        <span>{items[0]?.date}</span>
        <span>{items[items.length - 1]?.date}</span>
      </div>
    </div>
  )
}

function Distribution({ title, items, label = 'count' }) {
  const total = items.reduce((sum, item) => sum + item[label], 0)
  return (
    <section className="insight-panel-card">
      <h3>{title}</h3>
      {items.length ? (
        <ul className="insight-distribution">
          {items.map((item) => (
            <li key={item._id || 'Other'}>
              <span>{item._id || 'Other'}</span>
              <span className="insight-distribution-track">
                <i style={{ width: `${total ? (item[label] / total) * 100 : 0}%` }} />
              </span>
              <strong>{item[label]}</strong>
            </li>
          ))}
        </ul>
      ) : <p className="admin-empty">No data for this period yet.</p>}
    </section>
  )
}

function DonutChart({ title, items, valueKey = 'count' }) {
  const colors = [
    'var(--theme-primary)',
    '#69b8a8',
    '#8d84d8',
    '#d59b54',
    '#c76f7a',
    '#78a4d3',
    '#9aaf65',
  ]
  const total = items.reduce((sum, item) => sum + item[valueKey], 0)
  let currentAngle = 0
  const slices = items.map((item, index) => {
    const nextAngle = currentAngle + (total ? item[valueKey] / total * 360 : 0)
    const segment = `${colors[index % colors.length]} ${currentAngle}deg ${nextAngle}deg`
    currentAngle = nextAngle
    return { item, segment, color: colors[index % colors.length] }
  })

  return (
    <section className="insight-panel-card">
      <h3>{title}</h3>
      {total ? <div className="insight-donut-layout">
        <div className="insight-donut" role="img" aria-label={`${title} total ${total}`} style={{ background: `conic-gradient(${slices.map((slice) => slice.segment).join(', ')})` }}>
          <span>{total}</span>
        </div>
        <ul className="insight-donut-legend">{slices.map(({ item, color }) => (
          <li key={item._id || 'Other'} title={`${item._id || 'Other'}: ${item[valueKey]}`}>
            <i style={{ backgroundColor: color }} /><span>{item._id || 'Other'}</span><strong>{item[valueKey]}</strong>
          </li>
        ))}</ul>
      </div> : <p className="admin-empty">No data for this period yet.</p>}
    </section>
  )
}

function AnalyticsPanel({ request, apiUrl }) {
  const [range, setRange] = useState('30d')
  const [trendInterval, setTrendInterval] = useState('daily')
  const [trendMetric, setTrendMetric] = useState('visitors')
  const [customRange, setCustomRange] = useState({ start: '', end: '' })
  const [summary, setSummary] = useState(null)
  const [activity, setActivity] = useState({ items: [], page: 1, pages: 0, total: 0 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  function queryString(extra = {}) {
    const params = new URLSearchParams({ range, ...extra })
    if (range === 'custom') {
      params.set('start', customRange.start)
      params.set('end', customRange.end)
    }
    return params.toString()
  }

  useEffect(() => {
    if (range === 'custom' && (!customRange.start || !customRange.end)) return
    let active = true
    setLoading(true)
    setError('')
    Promise.all([
      request(`/analytics/summary?${queryString()}`),
      request(`/analytics/activity?${queryString({ page: String(page), limit: '20' })}`),
    ])
      .then(([nextSummary, nextActivity]) => {
        if (!active) return
        setSummary(nextSummary)
        setActivity(nextActivity)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [range, customRange.start, customRange.end, page])

  async function exportCsv() {
    try {
      setError('')
      const response = await fetch(`${apiUrl}/analytics/export.csv?${queryString()}`, {
        credentials: 'include',
      })
      if (!response.ok) {
        const result = await response.json().catch(() => ({}))
        throw new Error(result.message || `Export failed (${response.status})`)
      }
      const url = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = url
      link.download = 'portfolio-analytics.csv'
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const totals = summary?.totals || {}
  const eventLabels = (summary?.eventCounts || []).map((item) => ({
    ...item,
    _id: item._id.replaceAll('_', ' '),
    count: item.count,
  }))

  return (
    <section className="admin-panel insight-workspace">
      <div className="admin-panel-heading">
        <div>
          <h2>Portfolio analytics</h2>
          <p className="admin-muted">Privacy-conscious activity collected from portfolio events. Visitor IDs are random browser IDs; IP addresses and precise locations are not stored.</p>
        </div>
        <button
          className="admin-button"
          type="button"
          onClick={exportCsv}
          disabled={loading || (range === 'custom' && (!customRange.start || !customRange.end))}
        >
          Export CSV
        </button>
      </div>
      <div className="insight-filters">
        <label>
          Date range
          <select value={range} onChange={(event) => { setRange(event.target.value); setPage(1) }}>
            <option value="today">Today</option>
            <option value="7d">7 days</option>
            <option value="30d">30 days</option>
            <option value="90d">90 days</option>
            <option value="12m">12 months</option>
            <option value="custom">Custom range</option>
          </select>
        </label>
        {range === 'custom' && (
          <>
            <label>From <input type="date" value={customRange.start} onChange={(event) => setCustomRange((current) => ({ ...current, start: event.target.value }))} /></label>
            <label>To <input type="date" value={customRange.end} onChange={(event) => setCustomRange((current) => ({ ...current, end: event.target.value }))} /></label>
          </>
        )}
      </div>
      {error && <p className="admin-alert admin-alert-error" role="alert">{error}</p>}
      {loading && !summary ? <p className="admin-muted" role="status">Loading analytics…</p> : null}
      {summary && (
        <>
          <StatCards items={[
            ['Total visits', totals.visits, <MetricGrowth key="t" metric={summary.growth.visits} />],
            ['Unique visitors', totals.uniqueVisitors, <MetricGrowth key="v" metric={summary.growth.visitors} />],
            ['Page views', totals.pageViews, <MetricGrowth key="p" metric={summary.growth.pageViews} />],
            ['Project views', summary.projects.reduce((sum, item) => sum + item.views, 0), 'Project detail pages'],
            ['Resume downloads', totals.resumes, <MetricGrowth key="r" metric={summary.growth.resumes} />],
            ['Contact submissions', totals.contacts, <MetricGrowth key="c" metric={summary.growth.contacts} />],
            ['Contact conversion', `${totals.contactConversion || 0}%`, 'Submissions / unique visitors'],
          ]} />
          <section className="insight-panel-card insight-trend-card">
            <div className="insight-section-heading">
              <div><h3>Activity trends</h3><span>{totals.newVisitors || 0} new · {totals.returningVisitors || 0} returning visitors</span></div>
              <div className="insight-chart-filters">
                <label className="insight-inline-filter">Metric
                  <select value={trendMetric} onChange={(event) => setTrendMetric(event.target.value)}>
                    <option value="visitors">Unique visitors</option><option value="visits">Visits</option><option value="pageViews">Page views</option><option value="resumes">Resume downloads</option><option value="contacts">Contact submissions</option>
                  </select>
                </label>
                <label className="insight-inline-filter">Interval
                  <select value={trendInterval} onChange={(event) => setTrendInterval(event.target.value)}>
                    <option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="yearly">Yearly</option>
                  </select>
                </label>
              </div>
            </div>
            <DailyTrend items={summary.trends?.[trendInterval] || summary.daily} metric={trendMetric} />
          </section>
          {summary.geographyUnavailable && (
            <p className="admin-muted">Country and city statistics are not available: the server is not configured with a trusted geolocation provider.</p>
          )}
          <div className="insight-grid">
            <DonutChart title="Event distribution" items={eventLabels} />
            <DonutChart title="Traffic sources" items={summary.sources} valueKey="visits" />
            <Distribution title="Devices" items={summary.devices} />
            <Distribution title="Browsers" items={summary.browsers} />
            <Distribution title="Operating systems" items={summary.operatingSystems} />
            <section className="insight-panel-card">
              <h3>Most viewed pages</h3>
              <RankedRows items={summary.pages} valueKey="views" empty="No page views yet." />
            </section>
            <section className="insight-panel-card">
              <h3>Most viewed projects</h3>
              <RankedRows items={summary.projects} valueKey="views" empty="No project views yet." />
            </section>
            <section className="insight-panel-card">
              <h3>Most viewed sections</h3>
              <RankedRows items={summary.sections} valueKey="views" empty="No section views yet." />
            </section>
          </div>
          <section className="insight-panel-card">
            <div className="insight-section-heading"><h3>Recent activity</h3><span>{activity.total} events</span></div>
            {activity.items.length ? (
              <div className="insight-table-wrap">
                <table className="insight-table">
                  <thead><tr><th>Activity</th><th>Page / target</th><th>Source</th><th>Device</th><th>Date</th></tr></thead>
                  <tbody>{activity.items.map((item) => (
                    <tr key={item._id}>
                      <td>{item.event.replaceAll('_', ' ')}</td>
                      <td>{item.target || item.section || item.path}</td>
                      <td>{item.source || 'Direct'}</td>
                      <td>{item.device} · {item.browser}</td>
                      <td>{formatDate(item.createdAt)}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <p className="admin-empty">No visitor events recorded for this period.</p>}
            <Pagination page={activity.page} pages={activity.pages} onChange={setPage} />
          </section>
        </>
      )}
    </section>
  )
}

function RankedRows({ items, valueKey, empty }) {
  return items.length ? (
    <ol className="insight-ranked-list">
      {items.map((item) => <li key={item._id || 'other'}><span>{item._id || 'Other'}</span><strong>{item[valueKey]}</strong></li>)}
    </ol>
  ) : <p className="admin-empty">{empty}</p>
}

function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null
  return (
    <div className="insight-pagination">
      <button className="admin-button" type="button" onClick={() => onChange(page - 1)} disabled={page <= 1}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button className="admin-button" type="button" onClick={() => onChange(page + 1)} disabled={page >= pages}>Next</button>
    </div>
  )
}

function ContactsPanel({ request }) {
  const [contacts, setContacts] = useState([])
  const [stats, setStats] = useState(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [category, setCategory] = useState('all')
  const [sort, setSort] = useState('newest')
  const [dateRange, setDateRange] = useState({ start: '', end: '' })
  const [templates, setTemplates] = useState({ subject: 'Re: {{subject}}', body: '' })
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(0)
  const [selectedIds, setSelectedIds] = useState([])
  const [selected, setSelected] = useState(null)
  const [note, setNote] = useState('')
  const [reply, setReply] = useState({ subject: '', body: '' })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)

  async function loadContacts() {
    setLoading(true)
    setError('')
    const params = new URLSearchParams({ page: String(page), limit: '20', search, status, category, sort })
    if (dateRange.start) params.set('start', dateRange.start)
    if (dateRange.end) params.set('end', `${dateRange.end}T23:59:59.999Z`)
    try {
      const [list, nextStats, nextTemplates] = await Promise.all([
        request(`/contacts?${params}`),
        request('/contacts/stats'),
        request('/contacts/templates'),
      ])
      setContacts(list.items)
      setPages(list.pages)
      setStats(nextStats)
      setTemplates(nextTemplates)
      setSelectedIds((ids) => ids.filter((id) => list.items.some((item) => item._id === id)))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadContacts()   }, [search, status, category, sort, dateRange.start, dateRange.end, page])

  function openContact(contact) {
    setSelected(contact)
    const fill = (template, fallback) => (template || fallback)
      .replaceAll('{{name}}', contact.name || '')
      .replaceAll('{{email}}', contact.email || '')
      .replaceAll('{{subject}}', contact.subject || 'your message')
    setReply({
      subject: fill(templates.subject, `Re: ${contact.subject || 'Your message'}`),
      body: fill(templates.body, ''),
    })
  }

  async function saveContact(id, values) {
    try {
      const result = await request(`/contacts/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(values),
      })
      setSelected(result.contact)
      setNotice('Contact updated.')
      await loadContacts()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function bulk(action) {
    try {
      await request('/contacts/bulk', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds, action }),
      })
      setSelectedIds([])
      if (selected && action === 'delete') setSelected(null)
      setNotice(`Bulk action "${action}" completed.`)
      await loadContacts()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function addNote(event) {
    event.preventDefault()
    if (!selected || !note.trim()) return
    try {
      const result = await request(`/contacts/${selected._id}/notes`, {
        method: 'POST',
        body: JSON.stringify({ content: note }),
      })
      setSelected(result.contact)
      setNote('')
      setNotice('Private note added.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function sendReply(event) {
    event.preventDefault()
    if (!selected) return
    try {
      const result = await request(`/contacts/${selected._id}/reply`, {
        method: 'POST',
        body: JSON.stringify(reply),
      })
      setSelected(result.contact)
      setReply({ subject: '', body: '' })
      setNotice('Email reply sent successfully.')
      await loadContacts()
    } catch (requestError) {
      if (requestError.details?.contact) {
        setSelected(requestError.details.contact)
        await loadContacts()
      }
      setError(requestError.message)
    }
  }

  async function removeContact() {
    if (!selected || !window.confirm(`Permanently delete the message from ${selected.name}?`)) return
    try {
      await request(`/contacts/${selected._id}`, { method: 'DELETE' })
      setSelected(null)
      setNotice('Contact deleted.')
      await loadContacts()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const trendMax = Math.max(1, ...(stats?.monthly || []).map((item) => item.count))

  return (
    <section className="admin-panel insight-workspace">
      <div className="admin-panel-heading">
        <div><h2>Contact inbox</h2><p className="admin-muted">Search, organize, and reply to contact form submissions.</p></div>
      </div>
      {stats && <StatCards items={[
        ['All messages', stats.total],
        ['New', stats.new],
        ['Unread', stats.unread],
        ['Replied', stats.replied],
        ['Important', stats.important],
        ['Spam', stats.spam],
      ]} />}
      {error && <p className="admin-alert admin-alert-error" role="alert">{error}</p>}
      {notice && <p className="admin-alert admin-alert-success" role="status">{notice}</p>}
      <section className="insight-panel-card">
        <div className="insight-section-heading"><h3>Monthly submissions</h3></div>
        {stats?.monthly?.length ? <div className="insight-month-bars">
          {stats.monthly.map((item) => <div key={item._id} title={`${item._id}: ${item.count}`}>
            <i style={{ height: `${Math.max(4, item.count / trendMax * 100)}%` }} />
            <small>{item._id}</small>
            <b>{item.count}</b>
          </div>)}
        </div> : <p className="admin-empty">No contact submissions yet.</p>}
      </section>
      <div className="contact-inbox-layout">
        <section className="insight-panel-card contact-list-panel">
          <div className="insight-filters contact-filters">
            <label>Search <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Name, email, message" /></label>
            <label>Status <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}>
              <option value="all">All statuses</option>{contactStatuses.map((value) => <option key={value}>{value}</option>)}
            </select></label>
            <label>Category <select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1) }}>
              <option value="all">All categories</option>{contactCategories.map((value) => <option key={value}>{value}</option>)}
            </select></label>
            <label>Sort <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="newest">Newest</option><option value="oldest">Oldest</option><option value="priority">Priority</option>
            </select></label>
            <label>From <input type="date" value={dateRange.start} onChange={(event) => { setDateRange((range) => ({ ...range, start: event.target.value })); setPage(1) }} /></label>
            <label>To <input type="date" value={dateRange.end} onChange={(event) => { setDateRange((range) => ({ ...range, end: event.target.value })); setPage(1) }} /></label>
          </div>
          {selectedIds.length > 0 && <div className="contact-bulk-actions">
            <span>{selectedIds.length} selected</span>
            {['read', 'unread', 'important', 'archive', 'restore', 'spam', 'delete'].map((action) => (
              <button type="button" className="admin-button" key={action} onClick={() => {
                if (action === 'delete' && !window.confirm(`Permanently delete ${selectedIds.length} messages?`)) return
                bulk(action)
              }}>{action}</button>
            ))}
          </div>}
          {loading ? <p className="admin-muted" role="status">Loading messages…</p> : contacts.length ? (
            <div className="contact-message-list">
              {contacts.map((contact) => <article className={`contact-message-row ${selected?._id === contact._id ? 'is-selected' : ''}`} key={contact._id}>
                <input aria-label={`Select message from ${contact.name}`} type="checkbox" checked={selectedIds.includes(contact._id)} onChange={(event) => setSelectedIds((ids) => event.target.checked ? [...ids, contact._id] : ids.filter((id) => id !== contact._id))} />
                <button type="button" className="contact-message-open" onClick={() => openContact(contact)}>
                  <span className="contact-message-row-heading"><strong>{contact.name}</strong><time>{formatDate(contact.createdAt)}</time></span>
                  <span className="contact-message-subject">{contact.subject || 'No subject'} · {contact.email}</span>
                  <span className="contact-message-preview">{contact.message}</span>
                  <span className="contact-message-tags"><i>{contact.status}</i><i>{contact.category}</i>{contact.isImportant && <i>Important</i>}</span>
                </button>
              </article>)}
            </div>
          ) : <p className="admin-empty">No messages match these filters.</p>}
          <Pagination page={page} pages={pages} onChange={setPage} />
        </section>
        {selected ? <aside className="insight-panel-card contact-detail-panel">
          <div className="insight-section-heading">
            <div><h3>{selected.subject || 'Contact message'}</h3><p className="admin-muted">{selected.name} · <a href={`mailto:${selected.email}`}>{selected.email}</a></p></div>
            <button type="button" className="admin-button" onClick={() => setSelected(null)}>Close</button>
          </div>
          <p className="admin-muted">Received {formatDate(selected.createdAt)}</p>
          <p className="contact-full-message">{selected.message}</p>
          <div className="insight-filters">
            <label>Status <select value={selected.status} onChange={(event) => saveContact(selected._id, { status: event.target.value })}>
              {contactStatuses.map((value) => <option key={value}>{value}</option>)}
            </select></label>
            <label>Category <select value={selected.category} onChange={(event) => saveContact(selected._id, { category: event.target.value })}>
              {contactCategories.map((value) => <option key={value}>{value}</option>)}
            </select></label>
          </div>
          <div className="contact-detail-actions">
            <button type="button" className="admin-button" onClick={() => saveContact(selected._id, { isImportant: !selected.isImportant })}>{selected.isImportant ? 'Remove important' : 'Mark important'}</button>
            <button type="button" className="admin-button" onClick={() => saveContact(selected._id, { status: selected.status === 'Archived' ? 'Read' : 'Archived' })}>{selected.status === 'Archived' ? 'Restore' : 'Archive'}</button>
            <button type="button" className="admin-button admin-button-danger" onClick={removeContact}>Delete</button>
          </div>
          <h3>Conversation history</h3>
          {selected.replies?.length ? selected.replies.map((item, index) => <article className={`contact-history-item ${item.status === 'failed' ? 'is-failed' : ''}`} key={`${item.sentAt}-${index}`}><strong>{item.status === 'failed' ? 'Failed reply attempt' : 'Sent reply'} · {formatDate(item.sentAt)}</strong><p>{item.subject}</p><p>{item.body}</p>{item.failureReason && <small>{item.failureReason}</small>}</article>) : <p className="admin-empty">No replies sent.</p>}
          <form className="admin-form contact-compose-form" onSubmit={sendReply}>
            <h3>Reply by email</h3>
            <label>Subject<input value={reply.subject} onChange={(event) => setReply((current) => ({ ...current, subject: event.target.value }))} required maxLength={200} /></label>
            <label>Message<textarea rows={5} value={reply.body} onChange={(event) => setReply((current) => ({ ...current, body: event.target.value }))} required maxLength={10000} /></label>
            <button className="admin-button admin-button-primary">Send reply</button>
            <small className="admin-muted">Reply will be sent as plain text using configured SMTP settings.</small>
          </form>
          <h3>Private admin notes</h3>
          {selected.notes?.map((item, index) => <article className="contact-note" key={`${item.createdAt}-${index}`}><p>{item.content}</p><small>{formatDate(item.createdAt)}</small></article>)}
          <form className="admin-form contact-compose-form" onSubmit={addNote}>
            <label>Add note<textarea rows={3} value={note} onChange={(event) => setNote(event.target.value)} maxLength={2000} required /></label>
            <button className="admin-button">Save private note</button>
          </form>
        </aside> : <aside className="insight-panel-card contact-detail-empty"><p className="admin-empty">Select a message to view its details and reply.</p></aside>}
      </div>
    </section>
  )
}

function GitHubPanel({ request }) {
  const [data, setData] = useState(null)
  const [search, setSearch] = useState('')
  const [language, setLanguage] = useState('all')
  const [sort, setSort] = useState('updated')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  async function load(force = false) {
    setError('')
    force ? setRefreshing(true) : setLoading(true)
    try {
      setData(await request(force ? '/github/refresh' : '/github', force ? { method: 'POST' } : {}))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }
  useEffect(() => { load() }, [])

  const languages = useMemo(() => [...new Set((data?.repositories || []).map((item) => item.language).filter(Boolean))].sort(), [data])
  const repositories = useMemo(() => (data?.repositories || [])
    .filter((item) => item.name.toLowerCase().includes(search.toLowerCase()))
    .filter((item) => language === 'all' || item.language === language)
    .sort((left, right) => sort === 'stars'
      ? right.stars - left.stars
      : sort === 'forks'
        ? right.forks - left.forks
        : new Date(right.updatedAt) - new Date(left.updatedAt)), [data, search, language, sort])

  return (
    <section className="admin-panel insight-workspace">
      <div className="admin-panel-heading">
        <div><h2>GitHub overview</h2><p className="admin-muted">Live public profile and repository data from GitHub’s API.</p></div>
        <button type="button" className="admin-button admin-button-primary" onClick={() => load(true)} disabled={refreshing}>{refreshing ? 'Syncing…' : 'Refresh from GitHub'}</button>
      </div>
      {loading && <p className="admin-muted" role="status">Loading GitHub data…</p>}
      {error && <p className="admin-alert admin-alert-error" role="alert">{error}</p>}
      {data && <>
        <p className="admin-muted">Last successful sync: {formatDate(data.lastSyncedAt)} · {data.stale ? 'Showing cached data (GitHub is temporarily unavailable).' : 'Live cache'}{data.warning ? ` · ${data.warning}` : ''}</p>
        {data.repositoryListTruncated && <p className="admin-muted">Showing the first {data.fetchedRepositoryCount} repositories; pagination is capped to protect the GitHub API rate limit.</p>}
        {data.profile && <div className="github-profile-card">
          {data.profile.avatarUrl && <img src={data.profile.avatarUrl} alt={`${data.username} avatar`} />}
          <div><h3>{data.profile.name || data.username}</h3><a href={data.profile.profileUrl} target="_blank" rel="noreferrer">@{data.username}</a><p>{data.profile.bio || 'No public bio provided.'}</p>{data.profile.location && <small>{data.profile.location}</small>}</div>
        </div>}
        <StatCards items={[
          ['Public repositories', data.totals.publicRepositories],
          ['Stars received', data.totals.stars],
          ['Forks', data.totals.forks],
          ['Followers', data.profile.followers],
          ['Following', data.profile.following],
          ['GitHub contributions', data.contributions?.total ?? 'Unavailable'],
        ]} />
        <div className="insight-grid">
          <Distribution title="Languages across repositories" items={data.languageDistribution.map((item) => ({ _id: item.language, count: item.repositories }))} />
          <section className="insight-panel-card">
            <h3>Contribution calendar</h3>
            {data.contributions?.weeks ? <div className="github-heatmap">{data.contributions.weeks.map((week, index) => <div key={index}>{week.contributionDays.map((day) => <i key={day.date} title={`${day.date}: ${day.contributionCount} contributions`} data-level={day.contributionCount === 0 ? 0 : day.contributionCount < 3 ? 1 : day.contributionCount < 6 ? 2 : day.contributionCount < 10 ? 3 : 4} />)}</div>)}</div> : <p className="admin-muted">{data.contributionLimitation}</p>}
          </section>
          {data.contributions && <>
            <section className="insight-panel-card"><h3>Contributions by month</h3><RankedRows items={data.contributions.monthly.map((item) => ({ _id: item.month, count: item.count }))} valueKey="count" empty="No contribution data was returned." /></section>
            <section className="insight-panel-card"><h3>Commit contributions by repository</h3><RankedRows items={data.contributions.repositories.map((item) => ({ _id: item.repository, count: item.contributions }))} valueKey="count" empty="No repository contribution data was returned." /></section>
          </>}
        </div>
        {data.contributions && <p className="admin-muted">GitHub’s contribution calendar may include activity hidden by account privacy settings. The repository breakdown and recent event feed are restricted to public repositories/events.</p>}
        <section className="insight-panel-card">
          <div className="insight-section-heading"><h3>Repositories ({repositories.length})</h3></div>
          <div className="insight-filters">
            <label>Search <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Repository name" /></label>
            <label>Language <select value={language} onChange={(event) => setLanguage(event.target.value)}><option value="all">All languages</option>{languages.map((value) => <option key={value}>{value}</option>)}</select></label>
            <label>Sort <select value={sort} onChange={(event) => setSort(event.target.value)}><option value="updated">Recently updated</option><option value="stars">Most stars</option><option value="forks">Most forks</option></select></label>
          </div>
          {repositories.length ? <div className="github-repository-grid">{repositories.map((repository) => <article className="github-repository-card" key={repository.id}>
            <h4><a href={repository.url} target="_blank" rel="noreferrer">{repository.name}</a></h4>
            <p>{repository.description || 'No description provided.'}</p>
            <div><span>{repository.language || 'No language'}</span><span>★ {repository.stars}</span><span>⑂ {repository.forks}</span><span>{repository.openIssues} open issues</span></div>
            {repository.topics?.length > 0 && <p className="github-topics">{repository.topics.map((topic) => <i key={topic}>{topic}</i>)}</p>}
            <small>{repository.visibility} · created {formatDate(repository.createdAt)} · updated {formatDate(repository.updatedAt)} · pushed {formatDate(repository.pushedAt)} · {repository.size} KB</small>
          </article>)}</div> : <p className="admin-empty">No repositories match these filters.</p>}
        </section>
        <div className="insight-grid">
          <section className="insight-panel-card"><h3>Recent commits</h3>{data.recentCommits.length ? <ul className="github-activity-list">{data.recentCommits.map((commit) => <li key={`${commit.sha}-${commit.date}`}><a href={commit.url} target="_blank" rel="noreferrer">{commit.message || commit.sha.slice(0, 7)}</a><small>{commit.repository} · {formatDate(commit.date)}</small></li>)}</ul> : <p className="admin-empty">No commits were included in recent public push events.</p>}</section>
          <section className="insight-panel-card"><h3>Recent public activity</h3>{data.recentActivity.length ? <ul className="github-activity-list">{data.recentActivity.map((event, index) => <li key={`${event.repository}-${event.date}-${index}`}><a href={event.url} target="_blank" rel="noreferrer">{event.type.replace('Event', '')}{event.action ? ` · ${event.action}` : ''}</a><small>{event.repository} · {formatDate(event.date)}{event.commits ? ` · ${event.commits} commits` : ''}</small></li>)}</ul> : <p className="admin-empty">No recent public activity was returned by GitHub.</p>}</section>
        </div>
      </>}
    </section>
  )
}

export default function AdminWorkspace({
  section,
  request,
  apiUrl,
  onHeroAppearanceSaved,
}) {
  if (section === 'analytics') return <AnalyticsPanel request={request} apiUrl={apiUrl} />
  if (section === 'contacts') return <ContactsPanel request={request} />
  if (section === 'github') return <GitHubPanel request={request} />
  if (section === 'hero-appearance') {
    return (
      <HeroAppearanceEditor
        request={request}
        onSettingsSaved={onHeroAppearanceSaved}
      />
    )
  }
  return null
}
