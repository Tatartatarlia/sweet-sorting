import type { Cell, GameState, Item, Layer, LevelDef, Shelf, SlotRef, SweetId } from './types'

let uidSeq = 1

function nextUid(): string {
  uidSeq += 1
  return `item-${uidSeq}`
}

export function emptyLayer(): Layer {
  return [null, null, null]
}

export function cloneShelves(shelves: Shelf[]): Shelf[] {
  return shelves.map((shelf) => ({
    id: shelf.id,
    lockedUntil: shelf.lockedUntil,
    layers: shelf.layers.map((layer) => [layer[0], layer[1], layer[2]] as Layer),
  }))
}

export function isUnlocked(shelf: Shelf, matches: number): boolean {
  return matches >= shelf.lockedUntil
}

export function frontOf(shelf: Shelf): Layer {
  return shelf.layers[0] ?? emptyLayer()
}

export function isFrontEmpty(shelf: Shelf): boolean {
  return frontOf(shelf).every((cell) => cell === null)
}

export function countItems(shelves: Shelf[]): number {
  let total = 0
  for (const shelf of shelves) {
    for (const layer of shelf.layers) {
      for (const cell of layer) {
        if (cell) total += 1
      }
    }
  }
  return total
}

export function createGame(level: LevelDef): GameState {
  const shelves: Shelf[] = level.shelves.map((def, id) => ({
    id,
    lockedUntil: def.lockedUntil ?? 0,
    layers: def.layers.map((row) => {
      const layer = emptyLayer()
      for (let i = 0; i < 3; i += 1) {
        const code = row[i] ?? '.'
        layer[i] = code === '.' ? null : { uid: nextUid(), type: code }
      }
      return layer
    }),
  }))

  const resolved = resolveBoard(shelves, 0)
  return finalize({
    levelId: level.id,
    shelves: resolved.shelves,
    matches: resolved.matches,
    moves: 0,
    status: 'playing',
  })
}

function compactShelf(shelf: Shelf): boolean {
  let moved = false
  while (shelf.layers.length > 1 && isFrontEmpty(shelf)) {
    shelf.layers.shift()
    moved = true
  }
  if (shelf.layers.length === 0) {
    shelf.layers = [emptyLayer()]
  }
  return moved
}

export function matchingShelfIds(shelves: Shelf[], matches: number): number[] {
  const ids: number[] = []
  for (const shelf of shelves) {
    if (!isUnlocked(shelf, matches)) continue
    const [a, b, c] = frontOf(shelf)
    if (a && b && c && a.type === b.type && b.type === c.type) {
      ids.push(shelf.id)
    }
  }
  return ids
}

export function resolveBoard(
  shelvesInput: Shelf[],
  matchesInput: number,
): { shelves: Shelf[]; matches: number; cleared: number; advanced: boolean } {
  const shelves = cloneShelves(shelvesInput)
  let matches = matchesInput
  let cleared = 0
  let advanced = false
  let guard = 0

  while (guard < 40) {
    guard += 1
    let stepAdvanced = false
    for (const shelf of shelves) {
      if (!isUnlocked(shelf, matches)) continue
      if (compactShelf(shelf)) stepAdvanced = true
    }
    if (stepAdvanced) advanced = true

    const matched = matchingShelfIds(shelves, matches)
    if (matched.length === 0) break

    for (const id of matched) {
      const shelf = shelves.find((entry) => entry.id === id)
      if (shelf) shelf.layers[0] = emptyLayer()
    }
    matches += matched.length
    cleared += matched.length
  }

  return { shelves, matches, cleared, advanced }
}

export function canPick(state: GameState, from: SlotRef): boolean {
  if (state.status !== 'playing') return false
  const shelf = state.shelves.find((entry) => entry.id === from.shelfId)
  if (!shelf || !isUnlocked(shelf, state.matches)) return false
  return Boolean(frontOf(shelf)[from.slot])
}

export function canDrop(state: GameState, from: SlotRef, to: SlotRef): boolean {
  if (!canPick(state, from)) return false
  if (from.shelfId === to.shelfId && from.slot === to.slot) return false
  const target = state.shelves.find((entry) => entry.id === to.shelfId)
  if (!target || !isUnlocked(target, state.matches)) return false
  return frontOf(target)[to.slot] === null
}

export function applyMove(state: GameState, from: SlotRef, to: SlotRef): GameState | null {
  if (!canDrop(state, from, to)) return null
  const shelves = cloneShelves(state.shelves)
  const source = shelves.find((entry) => entry.id === from.shelfId)
  const target = shelves.find((entry) => entry.id === to.shelfId)
  if (!source || !target) return null

  const item = frontOf(source)[from.slot]
  if (!item) return null
  source.layers[0][from.slot] = null
  target.layers[0][to.slot] = item

  const resolved = resolveBoard(shelves, state.matches)
  return finalize({
    ...state,
    shelves: resolved.shelves,
    matches: resolved.matches,
    moves: state.moves + 1,
  })
}

export function hasMoves(state: GameState): boolean {
  const occupied: SlotRef[] = []
  const vacant: SlotRef[] = []
  for (const shelf of state.shelves) {
    if (!isUnlocked(shelf, state.matches)) continue
    const front = frontOf(shelf)
    for (let slot = 0; slot < 3; slot += 1) {
      const ref = { shelfId: shelf.id, slot }
      if (front[slot]) occupied.push(ref)
      else vacant.push(ref)
    }
  }
  return occupied.length > 0 && vacant.length > 0
}

function finalize(state: GameState): GameState {
  if (countItems(state.shelves) === 0) {
    return { ...state, status: 'won' }
  }
  if (!hasMoves(state)) {
    return { ...state, status: 'lost' }
  }
  return { ...state, status: 'playing' }
}

export function listEmptySlots(state: GameState): SlotRef[] {
  const slots: SlotRef[] = []
  for (const shelf of state.shelves) {
    if (!isUnlocked(shelf, state.matches)) continue
    const front = frontOf(shelf)
    for (let slot = 0; slot < 3; slot += 1) {
      if (!front[slot]) slots.push({ shelfId: shelf.id, slot })
    }
  }
  return slots
}

export function findHint(state: GameState): { from: SlotRef; to: SlotRef } | null {
  if (state.status !== 'playing') return null
  const picks: SlotRef[] = []
  for (const shelf of state.shelves) {
    if (!isUnlocked(shelf, state.matches)) continue
    const front = frontOf(shelf)
    for (let slot = 0; slot < 3; slot += 1) {
      if (front[slot]) picks.push({ shelfId: shelf.id, slot })
    }
  }
  const drops = listEmptySlots(state)

  let fallback: { from: SlotRef; to: SlotRef } | null = null
  let groupMove: { from: SlotRef; to: SlotRef } | null = null
  let freeMove: { from: SlotRef; to: SlotRef } | null = null

  for (const from of picks) {
    for (const to of drops) {
      if (!canDrop(state, from, to)) continue
      if (from.shelfId === to.shelfId) continue
      const next = applyMove(state, from, to)
      if (!next) continue
      if (next.matches > state.matches || next.status === 'won') {
        return { from, to }
      }
      if (!fallback) fallback = { from, to }

      const item = frontOf(state.shelves.find((s) => s.id === from.shelfId)!)[from.slot]
      const targetFront = frontOf(state.shelves.find((s) => s.id === to.shelfId)!)
      const sameCount = targetFront.filter((cell) => cell && item && cell.type === item.type).length
      if (sameCount >= 1 && !groupMove) groupMove = { from, to }

      const sourceFront = frontOf(state.shelves.find((s) => s.id === from.shelfId)!)
      const sourceLeft = sourceFront.filter((cell) => cell).length
      if (sourceLeft === 1 && !freeMove) freeMove = { from, to }
    }
  }

  return groupMove ?? freeMove ?? fallback
}

export function serializeShelves(shelves: Shelf[], matches: number): string {
  return `${matches}|${shelves
    .map((shelf) =>
      shelf.layers
        .map((layer) => layer.map((cell) => (cell ? cell.type : '.')).join(','))
        .join('/'),
    )
    .join(';')}`
}

export function peekItem(state: GameState, ref: SlotRef): Item | null {
  const shelf = state.shelves.find((entry) => entry.id === ref.shelfId)
  if (!shelf) return null
  return frontOf(shelf)[ref.slot]
}

export function typeCounts(level: LevelDef): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const shelf of level.shelves) {
    for (const layer of shelf.layers) {
      for (const code of layer) {
        if (code !== '.') counts[code] = (counts[code] ?? 0) + 1
      }
    }
  }
  return counts
}

export function assertLevelValid(level: LevelDef): void {
  const counts = typeCounts(level)
  for (const [type, count] of Object.entries(counts)) {
    if (count % 3 !== 0) {
      throw new Error(`Level ${level.id} type ${type} count ${count} is not a multiple of 3`)
    }
  }
  for (const shelf of level.shelves) {
    for (const layer of shelf.layers) {
      if (layer.length !== 3) {
        throw new Error(`Level ${level.id} shelf layer must have 3 slots`)
      }
    }
  }
}

export function remainingByType(shelves: Shelf[]): Partial<Record<SweetId, number>> {
  const counts: Partial<Record<SweetId, number>> = {}
  for (const shelf of shelves) {
    for (const layer of shelf.layers) {
      for (const cell of layer) {
        if (cell) counts[cell.type] = (counts[cell.type] ?? 0) + 1
      }
    }
  }
  return counts
}

export type { Cell }
