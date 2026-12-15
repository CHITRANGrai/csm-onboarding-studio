import { useMemo, useState } from "react"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { IMPLEMENTATIONS, STAGES, money, type Impl } from "./data"

export default function App() {
  const [extra, setExtra] = useState<Record<string, number>>({})
  const [selected, setSelected] = useState(IMPLEMENTATIONS[0].id)
  const [segment, setSegment] = useState("All")

  const rows = useMemo(() => {
    return IMPLEMENTATIONS.map((row) => {
      const stage = Math.min(STAGES.length - 1, row.stage + (extra[row.id] ?? 0))
      const advanced = stage !== row.stage
      const days = advanced ? 0 : row.days
      const sla = STAGES[stage].sla
      return { ...row, stage, days, stuck: days > sla, live: stage < STAGES.length - 1 || days === 0 }
    })
  }, [extra])

  const view = rows.filter((row) => segment === "All" || row.segment === segment)
  const current = rows.find((row) => row.id === selected) ?? view[0]
  const stuck = view.filter((row) => row.stuck)
  const activated = view.filter((row) => row.stage >= 6).length
  const median = medianOf(view.map((row) => row.age))
  const funnel = STAGES.map((stage, index) => ({
    name: stage.name,
    Accounts: view.filter((row) => row.stage === index).length,
  }))

  return (
    <div className="app">
      <p className="eyebrow">Fieldnote · implementation</p>
      <h1>Onboarding studio</h1>
      <p className="lede">
        Synthetic book of 72 implementations. A stage turns red when the days in that stage pass the limit.
        Completing the milestone moves the account forward and resets the clock. Snapshot 31 March 2026.
      </p>
      <section className="kpis">
        <Kpi label="In this view" value={String(view.length)} />
        <Kpi label="Past the stage limit" value={String(stuck.length)} />
        <Kpi label="Reached first value" value={`${view.length ? Math.round((activated / view.length) * 100) : 0}%`} />
        <Kpi label="Median days since kickoff" value={String(median)} />
      </section>
      <p>
        <select value={segment} onChange={(e) => setSegment(e.target.value)}>
          {["All", "SMB", "Mid-market", "Enterprise"].map((item) => <option key={item}>{item}</option>)}
        </select>
      </p>
      <div className="card" style={{ padding: 12, marginBottom: 12 }}>
        <h2 style={{ margin: "4px 8px 8px", fontSize: 15 }}>Where accounts sit</h2>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={funnel}>
            <CartesianGrid stroke="#e3eeea" vertical={false} />
            <XAxis dataKey="name" interval={0} tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="Accounts" fill="#0e3b36" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="board">
        {STAGES.map((stage, index) => (
          <div className="col" key={stage.name}>
            <h2>{stage.name}<br /><span className="note">limit {stage.sla}d</span></h2>
            {view.filter((row) => row.stage === index).map((row) => (
              <button key={row.id} className={row.id === current.id ? "card-btn on" : "card-btn"} onClick={() => setSelected(row.id)}>
                <b>{row.account}</b>
                <div className="note">{row.segment} · {money(row.arr)}</div>
                <div className={row.stuck ? "stuck" : "ok"}>{row.days}d in stage {row.stuck ? "· past limit" : "· inside limit"}</div>
              </button>
            ))}
          </div>
        ))}
      </div>
      {current && (
        <section className="layout">
          <article className="detail">
            <p className="note">{current.id} · {current.plan} · pod {current.pod}</p>
            <h3>{current.account}</h3>
            <p>{current.useCase}. Champion on the handoff: {current.champion}.</p>
            <p className="note">Sales gap: {current.gap}. Promised path is {current.age} days from kickoff.</p>
            {STAGES.map((stage, index) => (
              <div className="check" key={stage.name}>
                <span>{index < current.stage ? "Done" : index === current.stage ? "Now" : "Ahead"} · {stage.name}</span>
                <b>{index === current.stage ? `${current.days}d / ${stage.sla}d` : ""}</b>
              </div>
            ))}
            <p>
              <button
                className="advance"
                disabled={current.stage >= STAGES.length - 1}
                onClick={() => setExtra({ ...extra, [current.id]: (extra[current.id] ?? 0) + 1 })}
              >
                {current.stage >= STAGES.length - 1 ? "Live" : `Complete ${STAGES[current.stage].name}`}
              </button>
            </p>
          </article>
          <article className="detail">
            <h3>Handoff note</h3>
            <p>Use case: {current.useCase}.</p>
            <p>ARR on the order: {money(current.arr)}. Segment: {current.segment}.</p>
            <p>Blocker to clear before the next milestone: {current.gap}.</p>
            <p className="note">
              {stuck.length} accounts in this filter are past their stage limit.
              The first job is the red cards, not a new kickoff.
            </p>
          </article>
        </section>
      )}
    </div>
  )
}

function Kpi({ label, value }: { label: string; value: string }) {
  return <div className="kpi"><span>{label}</span><strong>{value}</strong></div>
}

function medianOf(values: number[]) {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2)
}
