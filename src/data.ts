export const STAGES = [
  { name: "Handoff", sla: 3 },
  { name: "Kickoff", sla: 5 },
  { name: "SSO", sla: 7 },
  { name: "Sandbox", sla: 4 },
  { name: "Import", sla: 10 },
  { name: "Training", sla: 7 },
  { name: "First value", sla: 14 },
  { name: "Go-live", sla: 5 },
] as const

export type Impl = {
  id: string
  account: string
  segment: "SMB" | "Mid-market" | "Enterprise"
  plan: string
  arr: number
  stage: number
  days: number
  age: number
  champion: string
  useCase: string
  gap: string
  pod: string
}

function rng(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const FIRST = ["Cinder", "Pebble", "Orchid", "Umber", "Harbor", "Lumen", "Kin", "Sable", "Nova", "Quartz", "Bright", "Cobalt", "Marlow", "Helio", "Field"]
const LAST = ["Logistics", "Retail", "Schools", "Travel", "Health", "Pay", "Foods", "Media", "Legal", "Cloud", "Grid", "Learn"]
const USES = ["Replace the weekly ops export", "Give every store one login", "Close the invoice gap", "See which sites miss the SLA"]
const GAPS = ["No admin for SSO", "Import file has blank regions", "Champion has not joined", "Training date is open", "Sandbox is unused"]
const PODS = ["Asha", "Meera", "Rohan", "Dev"]
const CHAMPS = ["Ops lead", "IT admin", "Finance manager", "Founder"]

const rand = rng(21)
export const IMPLEMENTATIONS: Impl[] = Array.from({ length: 72 }, (_, i) => {
  const segmentRoll = rand()
  const segment = segmentRoll < 0.45 ? "SMB" : segmentRoll < 0.78 ? "Mid-market" : "Enterprise"
  const stage = Math.min(7, Math.floor(rand() * 8))
  const sla = STAGES[stage].sla
  const stuck = rand() < 0.42
  const days = stuck ? sla + 1 + Math.floor(rand() * 12) : 1 + Math.floor(rand() * sla)
  return {
    id: `FN-${1100 + i}`,
    account: `${FIRST[i % FIRST.length]} ${LAST[Math.floor(rand() * LAST.length)]}`,
    segment,
    plan: segment === "SMB" ? "Starter" : segment === "Mid-market" ? "Growth" : "Scale",
    arr: segment === "SMB" ? 18000 + Math.floor(rand() * 40000) : segment === "Mid-market" ? 70000 + Math.floor(rand() * 90000) : 180000 + Math.floor(rand() * 220000),
    stage,
    days,
    age: 6 + stage * 8 + days,
    champion: CHAMPS[Math.floor(rand() * CHAMPS.length)],
    useCase: USES[Math.floor(rand() * USES.length)],
    gap: GAPS[Math.floor(rand() * GAPS.length)],
    pod: PODS[i % PODS.length],
  }
})

export function money(n: number) {
  if (n >= 1000) return `$${Math.round(n / 1000)}k`
  return `$${n}`
}
