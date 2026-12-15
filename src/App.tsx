import { useMemo, useState } from "react"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { IMPLEMENTATIONS, STAGES, money } from "./data"

const VIEWS = ["Board", "Stuck", "List"] as const

export default function App() {
  const [extra, setExtra] = useState<Record<string, number>>({})
  const [selected, setSelected] = useState(IMPLEMENTATIONS[0].id)
  const [segment, setSegment] = useState("All")
  const [view, setView] = useState<(typeof VIEWS)[number]>("Board")
  const [q, setQ] = useState("")
  const [feed, setFeed] = useState<string[]>([])
  const [toast, setToast] = useState("")

  const rows = useMemo(() => IMPLEMENTATIONS.map((row) => {
    const stage = Math.min(STAGES.length - 1, row.stage + (extra[row.id] ?? 0))
    const days = stage === row.stage ? row.days : 0
    return { ...row, stage, days, stuck: days > STAGES[stage].sla }
  }), [extra])

  const shown = rows.filter((row) => {
    if (segment !== "All" && row.segment !== segment) return false
    if (view === "Stuck" && !row.stuck) return false
    if (q && !`${row.account} ${row.id} ${row.pod}`.toLowerCase().includes(q.toLowerCase())) return false
    return true
  })
  const current = rows.find((row) => row.id === selected) ?? shown[0]
  const stuck = shown.filter((row) => row.stuck).length
  const activated = shown.filter((row) => row.stage >= 6).length
  const funnel = STAGES.map((stage, index) => ({ name: stage.name, Accounts: shown.filter((row) => row.stage === index).length }))

  function ping(message: string) {
    setToast(message)
    window.setTimeout(() => setToast(""), 2200)
  }
  function advance(id: string, name: string, stageName: string) {
    setExtra({ ...extra, [id]: (extra[id] ?? 0) + 1 })
    setFeed([`${name} cleared ${stageName}`, ...feed].slice(0, 6))
    ping(`${name} moved forward`)
  }
  function undo(id: string, name: string) {
    setExtra({ ...extra, [id]: Math.max(0, (extra[id] ?? 0) - 1) })
    ping(`${name} moved back one stage`)
  }

  return (
    <div className="shell">
      <aside className="side">
        <p className="brand"><span>Fieldnote</span>Onboarding</p>
        {VIEWS.map((item) => <button key={item} className={view === item ? "navbtn on" : "navbtn"} onClick={() => setView(item)}>{item}</button>)}
        <p className="note" style={{ color: "#d7e4df", marginTop: "auto" }}>{stuck} past the stage limit in this view.</p>
      </aside>
      <main className="main">
        <div className="top">
          <div>
            <h1>{view === "Board" ? "Implementation board" : view}</h1>
            <p className="lede">72 synthetic implementations. A stage is past its limit when the days in stage exceed the limit. Completing the milestone moves the account.</p>
          </div>
          <input className="search" placeholder="Search account or pod" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <section className="kpis">
          <Kpi label="In view" value={String(shown.length)} />
          <Kpi label="Past limit" value={String(stuck)} />
          <Kpi label="Reached first value" value={`${shown.length ? Math.round((activated / shown.length) * 100) : 0}%`} />
          <Kpi label="Live on the board" value={String(shown.filter((row) => row.stage < 7).length)} />
        </section>
        <p className="chips" style={{ display: "flex", gap: 8 }}>
          {["All", "SMB", "Mid-market", "Enterprise"].map((item) => (
            <button key={item} className="ghost" onClick={() => setSegment(item)} style={{ outline: segment === item ? "2px solid #102824" : undefined }}>{item}</button>
          ))}
        </p>
        <div className="card" style={{ padding: 12, marginBottom: 12 }}>
          <h2 style={{ margin: "4px 8px" }}>Stage counts</h2>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={funnel}><CartesianGrid stroke="#e3eeea" vertical={false} /><XAxis dataKey="name" interval={0} tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="Accounts" fill="#102824" radius={[6, 6, 0, 0]} /></BarChart>
          </ResponsiveContainer>
        </div>
        {view === "List" ? (
          <div className="list">
            {shown.map((row) => (
              <button key={row.id} className={row.id === current?.id ? "tile on" : "tile"} onClick={() => setSelected(row.id)}>
                <b>{row.account}</b> · {STAGES[row.stage].name} · <span className={row.stuck ? "stuck" : "ok"}>{row.days}d</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="board">
            {STAGES.map((stage, index) => (
              <div className="col" key={stage.name}>
                <h2>{stage.name}<br /><span className="note">limit {stage.sla}d</span></h2>
                {shown.filter((row) => row.stage === index).map((row) => (
                  <button key={row.id} className={row.id === current?.id ? "tile on" : "tile"} onClick={() => setSelected(row.id)}>
                    <b>{row.account}</b>
                    <div className="note">{row.segment} · {money(row.arr)}</div>
                    <div className={row.stuck ? "stuck" : "ok"}>{row.days}d {row.stuck ? "past limit" : "inside limit"}</div>
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
        {current && (
          <section className="layout">
            <article className="detail">
              <p className="note">{current.id} · {current.plan} · pod {current.pod}</p>
              <h3>{current.account}</h3>
              <div className="meter"><i style={{ width: `${((current.stage + 1) / STAGES.length) * 100}%` }} /></div>
              {STAGES.map((stage, index) => (
                <div className="check" key={stage.name}><span>{index < current.stage ? "Done" : index === current.stage ? "Now" : "Ahead"} · {stage.name}</span><b>{index === current.stage ? `${current.days}d / ${stage.sla}d` : ""}</b></div>
              ))}
              <p>
                <button className="advance" disabled={current.stage >= STAGES.length - 1} onClick={() => advance(current.id, current.account, STAGES[current.stage].name)}>{current.stage >= STAGES.length - 1 ? "Live" : `Complete ${STAGES[current.stage].name}`}</button>
                {" "}
                <button className="ghost" disabled={(extra[current.id] ?? 0) === 0} onClick={() => undo(current.id, current.account)}>Undo</button>
              </p>
            </article>
            <article className="detail">
              <h3>Handoff</h3>
              <p>{current.useCase}. Champion: {current.champion}.</p>
              <p className="note">Gap: {current.gap}. ARR {money(current.arr)}.</p>
              <h3>Latest moves</h3>
              <div className="feed">{feed.length === 0 && <div className="note">Complete a milestone to start the log.</div>}{feed.map((item) => <div key={item}>{item}</div>)}</div>
            </article>
          </section>
        )}
      </main>
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

function Kpi({ label, value }: { label: string; value: string }) {
  return <div className="kpi"><span>{label}</span><strong>{value}</strong></div>
}
