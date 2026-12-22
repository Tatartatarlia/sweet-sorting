import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { SweetIcon } from './components/SweetIcon'
import { sfx } from './game/audio'
import {
  applyMove,
  canDrop,
  canPick,
  countItems,
  createGame,
  findHint,
  frontOf,
  isUnlocked,
} from './game/engine'
import {
  clearEndlessSave,
  createEndlessGame,
  loadEndlessSave,
  randomSeed,
  saveEndlessProgress,
} from './game/endless'
import { LEVELS, getLevel } from './game/levels'
import { SWEETS } from './game/sweets'
import type { GameState, Item, SlotRef } from './game/types'
import './App.css'

const PROGRESS_KEY = 'sweet-sorting-progress'

interface DragState {
  from: SlotRef
  item: Item
  x: number
  y: number
}

type Mode = 'campaign' | 'endless'

function loadProgress(): number {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY)
    const value = raw ? Number(raw) : 1
    return Number.isFinite(value) ? Math.min(Math.max(value, 1), LEVELS.length) : 1
  } catch {
    return 1
  }
}

function saveProgress(levelId: number) {
  try {
    const current = loadProgress()
    if (levelId > current) localStorage.setItem(PROGRESS_KEY, String(levelId))
  } catch {
    // 本地存储不可用时仍可继续游戏
  }
}

export default function App() {
  const [screen, setScreen] = useState<'title' | 'play'>('title')
  const [mode, setMode] = useState<Mode>('campaign')
  const [levelId, setLevelId] = useState(1)
  const [endlessSeed, setEndlessSeed] = useState(() => randomSeed())
  const [unlocked, setUnlocked] = useState(() => loadProgress())
  const [endlessSave, setEndlessSave] = useState(() => loadEndlessSave())
  const [game, setGame] = useState<GameState>(() => createGame(getLevel(1)))
  const [history, setHistory] = useState<GameState[]>([])
  const [selected, setSelected] = useState<SlotRef | null>(null)
  const [drag, setDrag] = useState<DragState | null>(null)
  const [hint, setHint] = useState<{ from: SlotRef; to: SlotRef } | null>(null)
  const [burst, setBurst] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const dragRef = useRef<DragState | null>(null)
  const gameRef = useRef(game)

  useEffect(() => {
    gameRef.current = game
  }, [game])

  const level = getLevel(levelId)
  const remaining = countItems(game.shelves)
  const isEndless = mode === 'endless'

  const persistEndless = (nextGame: GameState, seed = endlessSeed) => {
    const save = { seed, game: nextGame }
    saveEndlessProgress(save)
    setEndlessSave(save)
  }

  const resetPlayUi = () => {
    setHistory([])
    setSelected(null)
    setHint(null)
    setDrag(null)
    setConfirmReset(false)
    setScreen('play')
  }

  const startLevel = (id: number) => {
    const next = createGame(getLevel(id))
    setMode('campaign')
    setLevelId(id)
    setGame(next)
    resetPlayUi()
  }

  const startEndless = (seed: number, restored?: GameState) => {
    const next = restored ?? createEndlessGame(seed)
    setMode('endless')
    setEndlessSeed(seed)
    setGame(next)
    persistEndless(next, seed)
    resetPlayUi()
  }

  const continueEndless = () => {
    const save = loadEndlessSave()
    if (save) startEndless(save.seed, save.game)
    else startEndless(randomSeed())
  }

  const resetEndlessRun = () => {
    clearEndlessSave()
    setEndlessSave(null)
    startEndless(randomSeed())
  }

  const exitToTitle = () => {
    if (mode === 'endless') persistEndless(gameRef.current)
    setConfirmReset(false)
    setScreen('title')
    setEndlessSave(loadEndlessSave())
  }

  const commit = (next: GameState, prev: GameState) => {
    setHistory((list) => [...list.slice(-29), prev])
    setGame(next)
    setSelected(null)
    setHint(null)
    if (next.matches > prev.matches) {
      sfx.match()
      setBurst(next.matches - prev.matches > 1 ? '连消！' : '三消！')
      window.setTimeout(() => setBurst(null), 700)
    } else {
      sfx.drop()
    }
    if (next.status === 'won') {
      sfx.win()
      if (mode === 'campaign') {
        saveProgress(Math.min(levelId + 1, LEVELS.length))
        setUnlocked(loadProgress())
      } else {
        persistEndless(next)
      }
    } else if (mode === 'endless') {
      persistEndless(next)
    }
    if (next.status === 'lost') sfx.lose()
  }

  const tryMove = (from: SlotRef, to: SlotRef) => {
    const current = gameRef.current
    const next = applyMove(current, from, to)
    if (!next) {
      sfx.invalid()
      return
    }
    commit(next, current)
  }

  const onSlotPointerDown = (ref: SlotRef, item: Item | null, event: PointerEvent) => {
    if (game.status !== 'playing') return
    if (item && canPick(game, ref)) {
      event.preventDefault()
      const nextDrag = { from: ref, item, x: event.clientX, y: event.clientY }
      dragRef.current = nextDrag
      setDrag(nextDrag)
      setSelected(ref)
      sfx.pick()
      try {
        ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
      } catch {
        // 部分环境下合成指针事件无法捕获，拖拽仍可继续
      }
      return
    }
    if (selected && canDrop(game, selected, ref)) {
      tryMove(selected, ref)
    } else if (selected) {
      setSelected(null)
    }
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!dragRef.current) return
    const nextDrag = { ...dragRef.current, x: event.clientX, y: event.clientY }
    dragRef.current = nextDrag
    setDrag(nextDrag)
  }

  const slotFromPoint = (x: number, y: number) => {
    const stack = document.elementsFromPoint(x, y)
    for (const node of stack) {
      const slotEl = (node as HTMLElement).closest?.('[data-shelf][data-slot]') as HTMLElement | null
      if (slotEl) return slotEl
    }
    return null
  }

  const onPointerUp = (event: PointerEvent) => {
    const currentDrag = dragRef.current
    dragRef.current = null
    setDrag(null)
    if (!currentDrag) return
    const slotEl = slotFromPoint(event.clientX, event.clientY)
    if (!slotEl) return
    const to = {
      shelfId: Number(slotEl.dataset.shelf),
      slot: Number(slotEl.dataset.slot),
    }
    if (to.shelfId === currentDrag.from.shelfId && to.slot === currentDrag.from.slot) return
    tryMove(currentDrag.from, to)
  }

  const undo = () => {
    const prev = history[history.length - 1]
    if (!prev) return
    setHistory((list) => list.slice(0, -1))
    setGame(prev)
    setSelected(null)
    setHint(null)
    if (mode === 'endless') persistEndless(prev)
  }

  const showHint = () => {
    const found = findHint(game)
    setHint(found)
  }

  const hintSlots = useMemo(() => {
    if (!hint) return new Set<string>()
    return new Set([`${hint.from.shelfId}-${hint.from.slot}`, `${hint.to.shelfId}-${hint.to.slot}`])
  }, [hint])

  const nextChallenge = () => {
    startEndless(randomSeed())
  }

  if (screen === 'title') {
    return (
      <div className="app-shell title-screen">
        <div className="bakery-card">
          <p className="eyebrow">橱窗整理 · 货架三消</p>
          <h1>Sweet Sorting</h1>
          <p className="subtitle">拖动甜品，同一柜凑齐 3 个相同即可消除。前排清空后，后排会推上来。</p>
          <div className="title-sweets">
            <SweetIcon type="cupcake" size={64} />
            <SweetIcon type="donut" size={64} />
            <SweetIcon type="macaron" size={64} />
          </div>
          <button className="primary-btn" onClick={() => startLevel(Math.min(unlocked, LEVELS.length))}>
            {unlocked > 1 ? '继续整理' : '开始营业'}
          </button>
          <button className="endless-btn" onClick={continueEndless}>
            {endlessSave ? '继续挑战模式' : '挑战模式'}
          </button>
          {endlessSave && (
            <button className="text-btn" onClick={resetEndlessRun}>
              重置挑战模式
            </button>
          )}
          <div className="level-grid">
            {LEVELS.map((entry) => (
              <button
                key={entry.id}
                className={`level-chip ${entry.id > unlocked ? 'locked' : ''} ${entry.id === unlocked ? 'current' : ''}`}
                disabled={entry.id > unlocked}
                onClick={() => startLevel(entry.id)}
              >
                {entry.id}
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`app-shell play-screen ${isEndless ? 'endless-play' : ''}`}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        dragRef.current = null
        setDrag(null)
      }}
    >
      <header className="hud">
        <button className="ghost-btn" onClick={exitToTitle}>
          {isEndless ? '退出' : '关卡'}
        </button>
        <div className="hud-center">
          <strong>
            {isEndless ? '挑战模式' : `第 ${level.id} 关 · ${level.name}`}
          </strong>
          <span>剩余 {remaining} · 步数 {game.moves}</span>
        </div>
        <button
          className="ghost-btn"
          onClick={() => (isEndless ? setConfirmReset(true) : startLevel(levelId))}
        >
          {isEndless ? '重置' : '重开'}
        </button>
      </header>

      <p className="tip-bar">
        {isEndless ? '四行三列橱窗，开局 75 至 99 个甜品。退出会保留进度，通关后刷新成新的挑战。' : level.tip}
      </p>

      <main className={`board ${isEndless ? 'endless-board' : ''}`}>
        {game.shelves.map((shelf) => {
          const unlockedShelf = isUnlocked(shelf, game.matches)
          const back = shelf.layers[1]
          const front = frontOf(shelf)
          return (
            <section
              key={shelf.id}
              className={`cabinet ${unlockedShelf ? '' : 'is-locked'} ${shelf.layers.length > 1 ? 'has-back' : ''}`}
            >
              <div className="cabinet-head">
                <span>橱窗 {shelf.id + 1}</span>
                {!unlockedShelf && (
                  <em className="head-badge">再消除 {Math.max(shelf.lockedUntil - game.matches, 1)} 次解锁</em>
                )}
                {unlockedShelf && shelf.layers.length > 2 && (
                  <em className="head-badge">还有 {shelf.layers.length - 1} 排</em>
                )}
              </div>
              {back && (
                <div className="row back-row" aria-hidden="true">
                  {back.map((cell, slot) => (
                    <div key={`back-${slot}`} className="slot back-slot">
                      {cell && <SweetIcon type={cell.type} size={isEndless ? 32 : 42} />}
                    </div>
                  ))}
                </div>
              )}
              <div className="row front-row">
                {front.map((cell, slot) => {
                  const ref = { shelfId: shelf.id, slot }
                  const key = `${shelf.id}-${slot}`
                  const isSelected = selected?.shelfId === shelf.id && selected.slot === slot
                  const isHint = hintSlots.has(key)
                  const draggingHere = drag?.from.shelfId === shelf.id && drag.from.slot === slot
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`slot front-slot ${cell ? 'filled' : 'empty'} ${isSelected ? 'selected' : ''} ${isHint ? 'hinted' : ''}`}
                      data-shelf={shelf.id}
                      data-slot={slot}
                      onPointerDown={(event) => onSlotPointerDown(ref, cell, event)}
                    >
                      {cell && !draggingHere && <SweetIcon type={cell.type} size={isEndless ? 40 : 56} />}
                      {cell && <span className="sr-only">{SWEETS[cell.type].name}</span>}
                    </button>
                  )
                })}
              </div>
            </section>
          )
        })}
      </main>

      <footer className="toolbar">
        <button className="tool-btn" onClick={undo} disabled={history.length === 0 || game.status !== 'playing'}>
          撤销
        </button>
        <button className="tool-btn" onClick={showHint} disabled={game.status !== 'playing'}>
          提示
        </button>
      </footer>

      {burst && <div className="burst">{burst}</div>}

      {drag && (
        <div className="drag-ghost" style={{ left: drag.x, top: drag.y }}>
          <SweetIcon type={drag.item.type} size={68} />
        </div>
      )}

      {confirmReset && (
        <div className="modal-mask">
          <div className="modal">
            <h2>重置本局？</h2>
            <p>当前进度会清空，并重新开始这一局挑战。</p>
            <div className="modal-actions">
              <button className="primary-btn" onClick={() => startEndless(endlessSeed)}>
                确认重置
              </button>
              <button className="tool-btn" onClick={() => setConfirmReset(false)}>
                继续玩
              </button>
            </div>
          </div>
        </div>
      )}

      {game.status !== 'playing' && !confirmReset && (
        <div className="modal-mask">
          <div className="modal">
            <h2>{game.status === 'won' ? '橱窗清空啦！' : '没有空位了'}</h2>
            <p>
              {game.status === 'won'
                ? isEndless
                  ? `挑战完成，用了 ${game.moves} 步。再来一局会换成新的橱窗。`
                  : `第 ${level.id} 关完成，用了 ${game.moves} 步。`
                : '试试撤销几步，或者重新整理这一柜。'}
            </p>
            <div className="modal-actions">
              {game.status === 'won' && isEndless && (
                <button className="primary-btn" onClick={nextChallenge}>
                  再来一局
                </button>
              )}
              {game.status === 'won' && !isEndless && levelId < LEVELS.length && (
                <button className="primary-btn" onClick={() => startLevel(levelId + 1)}>
                  下一关
                </button>
              )}
              <button
                className="tool-btn"
                onClick={() => (isEndless ? startEndless(endlessSeed) : startLevel(levelId))}
              >
                再玩一次
              </button>
              <button className="ghost-btn" onClick={exitToTitle}>
                返回关卡
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
