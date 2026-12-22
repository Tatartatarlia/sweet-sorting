export type SweetId =
  | 'cupcake'
  | 'donut'
  | 'macaron'
  | 'cookie'
  | 'icecream'
  | 'cake'
  | 'lollipop'
  | 'chocolate'
  | 'pudding'
  | 'candy'
  | 'strawberry'
  | 'waffle'

export interface Item {
  uid: string
  type: SweetId
}

export type Cell = Item | null
export type Layer = [Cell, Cell, Cell]

export interface Shelf {
  id: number
  lockedUntil: number
  layers: Layer[]
}

export interface LevelDef {
  id: number
  name: string
  tip: string
  shelves: {
    lockedUntil?: number
    layers: (SweetId | '.')[][]
  }[]
}

export interface GameState {
  levelId: number
  shelves: Shelf[]
  matches: number
  moves: number
  status: 'playing' | 'won' | 'lost'
}

export interface SlotRef {
  shelfId: number
  slot: number
}
