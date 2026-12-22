import { countItems, createGame, serializeShelves } from './engine'
import type { GameState, LevelDef, SweetId } from './types'

export const ENDLESS_SAVE_KEY = 'sweet-sorting-endless'
export const ENDLESS_SHELF_COUNT = 12
export const CHALLENGE_MIN_ITEMS = 75
export const CHALLENGE_MAX_ITEMS = 99

const ALL_TYPES: SweetId[] = [
  'cupcake',
  'donut',
  'macaron',
  'cookie',
  'icecream',
  'cake',
  'lollipop',
  'chocolate',
  'pudding',
  'candy',
  'strawberry',
  'waffle',
]

type Code = SweetId | '.'

interface WorkShelf {
  lockedUntil: number
  layers: Code[][]
}

export interface EndlessSave {
  seed: number
  game: GameState
}

function mulberry32(seed: number) {
  let value = seed >>> 0
  return () => {
    value += 0x6d2b79f5
    let t = value
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick<T>(rng: () => number, list: T[]): T {
  return list[Math.floor(rng() * list.length)]
}

function shuffle<T>(rng: () => number, list: T[]): T[] {
  const next = [...list]
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}

function emptyFront(): Code[] {
  return ['.', '.', '.']
}

function frontOf(shelf: WorkShelf): Code[] {
  return shelf.layers[0]
}

function emptySlots(shelves: WorkShelf[], skip = -1) {
  const slots: { shelf: number; slot: number }[] = []
  shelves.forEach((shelf, shelfIndex) => {
    if (shelfIndex === skip || shelf.lockedUntil > 0) return
    frontOf(shelf).forEach((cell, slot) => {
      if (cell === '.') slots.push({ shelf: shelfIndex, slot })
    })
  })
  return slots
}

function filledSlots(shelves: WorkShelf[], onlyShelf = -1) {
  const slots: { shelf: number; slot: number }[] = []
  shelves.forEach((shelf, shelfIndex) => {
    if (onlyShelf >= 0 && shelfIndex !== onlyShelf) return
    if (shelf.lockedUntil > 0) return
    frontOf(shelf).forEach((cell, slot) => {
      if (cell !== '.') slots.push({ shelf: shelfIndex, slot })
    })
  })
  return slots
}

function moveItem(shelves: WorkShelf[], from: { shelf: number; slot: number }, to: { shelf: number; slot: number }) {
  const item = shelves[from.shelf].layers[0][from.slot]
  shelves[from.shelf].layers[0][from.slot] = '.'
  shelves[to.shelf].layers[0][to.slot] = item
}

type GenOp =
  | { kind: 'move'; from: { shelf: number; slot: number }; to: { shelf: number; slot: number } }
  | { kind: 'place'; shelf: number }
  | { kind: 'push'; shelf: number }

function recordMove(
  shelves: WorkShelf[],
  from: { shelf: number; slot: number },
  to: { shelf: number; slot: number },
  ops: GenOp[],
) {
  moveItem(shelves, from, to)
  ops.push({ kind: 'move', from, to })
}

function freeShelf(shelves: WorkShelf[], rng: () => number, ops: GenOp[]): number | null {
  const ready = shelves
    .map((shelf, index) => ({ shelf, index }))
    .filter(({ shelf }) => shelf.lockedUntil === 0 && frontOf(shelf).every((cell) => cell === '.'))
  if (ready.length > 0) return pick(rng, ready).index

  const candidates = shuffle(
    rng,
    shelves
      .map((shelf, index) => ({ shelf, index }))
      .filter(({ shelf }) => shelf.lockedUntil === 0 && frontOf(shelf).some((cell) => cell !== '.')),
  )

  for (const candidate of candidates) {
    const moving = filledSlots(shelves, candidate.index)
    const targets = emptySlots(shelves, candidate.index)
    if (targets.length < moving.length) continue
    const chosen = shuffle(rng, targets).slice(0, moving.length)
    moving.forEach((from, i) => recordMove(shelves, from, chosen[i], ops))
    return candidate.index
  }
  return null
}

function scatterShelf(shelves: WorkShelf[], shelfIndex: number, rng: () => number, ops: GenOp[]) {
  const items = filledSlots(shelves, shelfIndex)
  for (const from of items) {
    if (rng() > 0.9) continue
    const targets = emptySlots(shelves, shelfIndex)
    if (targets.length === 0) break
    recordMove(shelves, from, pick(rng, targets), ops)
  }
}

function breakOpeningMatches(shelves: WorkShelf[], rng: () => number, ops: GenOp[]) {
  shelves.forEach((shelf, shelfIndex) => {
    const front = frontOf(shelf)
    if (front[0] !== '.' && front[0] === front[1] && front[1] === front[2]) {
      const targets = emptySlots(shelves, shelfIndex)
      if (targets.length > 0) recordMove(shelves, { shelf: shelfIndex, slot: 2 }, pick(rng, targets), ops)
    }
  })
}

function pushFullShelves(shelves: WorkShelf[], rng: () => number, maxDepth: number, ops: GenOp[], limit: number) {
  const full = shuffle(
    rng,
    shelves
      .map((shelf, index) => ({ shelf, index }))
      .filter(
        ({ shelf }) =>
          shelf.lockedUntil === 0 && shelf.layers.length < maxDepth && frontOf(shelf).every((cell) => cell !== '.'),
      ),
  )
  for (const target of full.slice(0, limit)) {
    target.shelf.layers.unshift(emptyFront())
    ops.push({ kind: 'push', shelf: target.index })
  }
}

export function randomSeed(): number {
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0
}

function toLevelDef(shelves: WorkShelf[]): LevelDef {
  return {
    id: 0,
    name: '挑战模式',
    tip: '四行三列橱窗，开局 75 至 99 个甜品。退出会保留进度，通关后刷新成新的挑战。',
    shelves: shelves.map((shelf) => ({
      lockedUntil: shelf.lockedUntil || undefined,
      layers: shelf.layers.map((layer) => layer as (SweetId | '.')[]),
    })),
  }
}

export function challengeItemCount(seed: number): number {
  const rng = mulberry32((seed || 1) ^ 0x9e3779b9)
  const options: number[] = []
  for (let count = CHALLENGE_MIN_ITEMS; count <= CHALLENGE_MAX_ITEMS; count += 3) {
    options.push(count)
  }
  return options[Math.floor(rng() * options.length)]
}

export function generateEndlessLevel(seed: number, targetItems = challengeItemCount(seed)): LevelDef {
  return generateEndlessBoard(seed, targetItems).level
}

export function generateEndlessBoard(
  seed: number,
  targetItems = challengeItemCount(seed),
): { level: LevelDef; ops: GenOp[]; lockIndex: number | null } {
  const rng = mulberry32(seed || 1)
  const shelves: WorkShelf[] = Array.from({ length: ENDLESS_SHELF_COUNT }, () => ({
    lockedUntil: 0,
    layers: [emptyFront()],
  }))
  const types = shuffle(rng, ALL_TYPES)
  const lockType = types[types.length - 1]
  const playableTypes = types.slice(0, types.length - 1)
  const playable = shelves.slice(0, ENDLESS_SHELF_COUNT - 1)
  const ops: GenOp[] = []
  const lockedItems = 3
  const targetTriples = Math.max(1, Math.round((targetItems - lockedItems) / 3))

  for (let triple = 0; triple < targetTriples; triple += 1) {
    if (emptySlots(playable).length < 6) {
      pushFullShelves(playable, rng, 3, ops, 4)
    } else if (rng() < 0.62) {
      pushFullShelves(playable, rng, 3, ops, 1)
    }
    const shelfIndex = freeShelf(playable, rng, ops)
    if (shelfIndex === null) {
      pushFullShelves(playable, rng, 3, ops, playable.length)
      const retry = freeShelf(playable, rng, ops)
      if (retry === null) break
      const type = playableTypes[triple % playableTypes.length]
      playable[retry].layers[0] = [type, type, type]
      ops.push({ kind: 'place', shelf: retry })
      scatterShelf(playable, retry, rng, ops)
      continue
    }
    const type = playableTypes[triple % playableTypes.length]
    playable[shelfIndex].layers[0] = [type, type, type]
    ops.push({ kind: 'place', shelf: shelfIndex })
    scatterShelf(playable, shelfIndex, rng, ops)
  }

  breakOpeningMatches(playable, rng, ops)
  breakOpeningMatches(playable, rng, ops)

  const lockIndex = ENDLESS_SHELF_COUNT - 1
  shelves[lockIndex] = {
    lockedUntil: 4,
    layers: [[lockType, lockType, lockType]],
  }

  return { level: toLevelDef(shelves), ops, lockIndex }
}

export function verifyEndlessBoard(seed: number, targetItems = challengeItemCount(seed)): boolean {
  const { level, ops, lockIndex } = generateEndlessBoard(seed, targetItems)
  const shelves: WorkShelf[] = level.shelves.map((shelf) => ({
    lockedUntil: shelf.lockedUntil ?? 0,
    layers: shelf.layers.map((layer) => [...layer]),
  }))
  let matches = 0

  for (let i = ops.length - 1; i >= 0; i -= 1) {
    const op = ops[i]
    if (op.kind === 'move') {
      const item = shelves[op.to.shelf].layers[0][op.to.slot]
      if (item === '.' || shelves[op.from.shelf].layers[0][op.from.slot] !== '.') return false
      shelves[op.to.shelf].layers[0][op.to.slot] = '.'
      shelves[op.from.shelf].layers[0][op.from.slot] = item
    } else if (op.kind === 'place') {
      const front = shelves[op.shelf].layers[0]
      if (front[0] === '.' || front[0] !== front[1] || front[1] !== front[2]) return false
      shelves[op.shelf].layers[0] = emptyFront()
      matches += 1
    } else if (op.kind === 'push') {
      if (!shelves[op.shelf].layers[0].every((cell) => cell === '.')) return false
      shelves[op.shelf].layers.shift()
    }
  }

  if (lockIndex !== null) {
    const locked = shelves[lockIndex]
    if (matches < locked.lockedUntil) return false
    locked.layers[0] = emptyFront()
  }

  return shelves.every((shelf) => shelf.layers.every((layer) => layer.every((cell) => cell === '.')))
}

function emptyUnlockedFrontSlots(game: GameState): number {
  let empty = 0
  for (const shelf of game.shelves) {
    if (shelf.lockedUntil > game.matches) continue
    for (const cell of shelf.layers[0] ?? []) {
      if (!cell) empty += 1
    }
  }
  return empty
}

export function createChallengeGame(seed: number, targetItems = challengeItemCount(seed)): GameState {
  let current = seed || 1
  for (let attempt = 0; attempt < 32; attempt += 1) {
    const game = createGame(generateEndlessLevel(current, targetItems))
    const items = countItems(game.shelves)
    if (
      items === targetItems &&
      items >= CHALLENGE_MIN_ITEMS &&
      items <= CHALLENGE_MAX_ITEMS &&
      game.status === 'playing' &&
      emptyUnlockedFrontSlots(game) >= 3 &&
      verifyEndlessBoard(current, targetItems)
    ) {
      return game
    }
    current = (current + 17 + attempt * 31) >>> 0
  }
  current = (seed || 1) ^ 0x85ebca6b
  for (let attempt = 0; attempt < 32; attempt += 1) {
    const game = createGame(generateEndlessLevel(current, CHALLENGE_MIN_ITEMS))
    if (
      countItems(game.shelves) === CHALLENGE_MIN_ITEMS &&
      game.status === 'playing' &&
      emptyUnlockedFrontSlots(game) >= 3 &&
      verifyEndlessBoard(current, CHALLENGE_MIN_ITEMS)
    ) {
      return game
    }
    current = (current + 17 + attempt * 31) >>> 0
  }
  return createGame(generateEndlessLevel(seed || 1, CHALLENGE_MIN_ITEMS))
}

export function createEndlessGame(seed: number): GameState {
  return createChallengeGame(seed)
}

export function endlessSignature(seed: number): string {
  const game = createEndlessGame(seed)
  return serializeShelves(game.shelves, game.matches)
}

export function loadEndlessSave(): EndlessSave | null {
  try {
    const raw = localStorage.getItem(ENDLESS_SAVE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as EndlessSave & { round?: number }
    if (!parsed?.game?.shelves || !parsed.seed) return null
    const items = countItems(parsed.game.shelves)
    if (items > CHALLENGE_MAX_ITEMS || items % 3 !== 0) return null
    const started = parsed.game.matches > 0 || parsed.game.moves > 0
    if (parsed.game.status === 'playing' && !started && (items < CHALLENGE_MIN_ITEMS || items > CHALLENGE_MAX_ITEMS)) {
      return null
    }
    if (parsed.game.status === 'playing' && started && items < 3) return null
    return { seed: parsed.seed, game: parsed.game }
  } catch {
    return null
  }
}

export function saveEndlessProgress(save: EndlessSave) {
  try {
    localStorage.setItem(ENDLESS_SAVE_KEY, JSON.stringify(save))
  } catch {
    // 本地存储不可用时仍可继续游戏
  }
}

export function clearEndlessSave() {
  try {
    localStorage.removeItem(ENDLESS_SAVE_KEY)
  } catch {
    // ignore
  }
}
