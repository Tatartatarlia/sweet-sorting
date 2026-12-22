import { assertLevelValid } from './engine'
import type { LevelDef } from './types'

export const LEVELS: LevelDef[] = [
  {
    id: 1,
    name: '第一炉出炉',
    tip: '把相同甜品拖到同一个柜子里，凑齐 3 个就会消除。',
    shelves: [
      { layers: [['cupcake', 'donut', 'cupcake']] },
      { layers: [['donut', '.', '.']] },
      { layers: [['donut', 'cupcake', '.']] },
    ],
  },
  {
    id: 2,
    name: '后排的秘密',
    tip: '前排全部清空后，藏在后面的甜品会推到前排。',
    shelves: [
      { layers: [['cupcake', 'donut', 'macaron'], ['macaron', 'macaron', 'cupcake']] },
      { layers: [['donut', 'cupcake', '.']] },
      { layers: [['donut', '.', '.']] },
      { layers: [['.', '.', '.']] },
    ],
  },
  {
    id: 3,
    name: '三层橱窗',
    tip: '先腾出空位，再把挡在前面的甜品挪走。',
    shelves: [
      { layers: [['cookie', 'icecream', 'cake'], ['cookie', 'icecream', 'cake']] },
      { layers: [['cookie', 'icecream', 'icecream'], ['cookie', 'icecream', 'cake']] },
      { layers: [['cake', 'cookie', 'icecream']] },
      { layers: [['cake', 'cake', '.']] },
      { layers: [['cookie', '.', '.']] },
    ],
  },
  {
    id: 4,
    name: '锁住的柜子',
    tip: '完成指定次数的三消后，锁住的柜子会打开。',
    shelves: [
      { layers: [['pudding', 'candy', 'pudding']] },
      { layers: [['candy', 'chocolate', 'candy']] },
      { layers: [['chocolate', 'pudding', 'chocolate']] },
      { layers: [['.', '.', '.']] },
      { lockedUntil: 2, layers: [['lollipop', 'lollipop', 'lollipop']] },
    ],
  },
  {
    id: 5,
    name: '午后茶歇',
    tip: '空位不多，每一步都要想清楚放到哪里。',
    shelves: [
      { layers: [['strawberry', 'waffle', 'donut'], ['strawberry', 'waffle', 'donut']] },
      { layers: [['waffle', 'donut', 'strawberry'], ['donut', 'strawberry', 'waffle']] },
      { layers: [['strawberry', '.', 'waffle']] },
      { layers: [['.', 'donut', '.']] },
      { layers: [['strawberry', 'waffle', 'donut']] },
    ],
  },
  {
    id: 6,
    name: '双层夹心',
    tip: '同一种甜品可能分散在前后排，先把前排清干净。',
    shelves: [
      { layers: [['macaron', 'cookie', 'macaron'], ['cake', 'cake', 'cookie'], ['macaron', 'cookie', 'cake']] },
      { layers: [['cookie', 'cake', '.'], ['macaron', '.', 'cake']] },
      { layers: [['cake', 'macaron', 'cookie']] },
      { layers: [['.', '.', '.']] },
      { layers: [['macaron', 'cookie', '.']] },
    ],
  },
  {
    id: 7,
    name: '橱窗整理日',
    tip: '锁柜打开前，先用外面的空位周转。',
    shelves: [
      { layers: [['icecream', 'candy', 'pudding'], ['icecream', 'candy', 'pudding']] },
      { layers: [['candy', 'pudding', 'icecream'], ['pudding', 'icecream', 'candy']] },
      { layers: [['icecream', '.', 'candy']] },
      { layers: [['.', 'pudding', '.']] },
      { lockedUntil: 3, layers: [['chocolate', 'chocolate', 'chocolate']] },
      { layers: [['icecream', 'candy', 'pudding']] },
    ],
  },
  {
    id: 8,
    name: '甜蜜仓库',
    tip: '种类变多了，优先清出一整柜空位。',
    shelves: [
      { layers: [['cupcake', 'lollipop', 'waffle'], ['donut', 'cupcake', 'lollipop']] },
      { layers: [['waffle', 'donut', 'cupcake'], ['lollipop', 'waffle', 'donut']] },
      { layers: [['lollipop', 'waffle', 'donut'], ['cupcake', '.', '.']] },
      { layers: [['.', '.', 'cupcake']] },
      { layers: [['donut', 'donut', '.']] },
      { layers: [['waffle', '.', 'lollipop']] },
      { layers: [['cupcake', 'lollipop', 'waffle']] },
    ],
  },
  {
    id: 9,
    name: '深夜烘焙坊',
    tip: '后排更深，注意别把空位填死。',
    shelves: [
      { layers: [['cake', 'cookie', 'strawberry'], ['cake', 'cookie', 'strawberry'], ['macaron', 'macaron', 'macaron']] },
      { layers: [['strawberry', 'cake', 'cookie'], ['strawberry', 'cake', 'cookie']] },
      { layers: [['cookie', 'strawberry', '.'], ['cake', '.', '.']] },
      { layers: [['cake', 'cookie', 'strawberry']] },
      { lockedUntil: 4, layers: [['pudding', 'pudding', 'pudding']] },
      { layers: [['.', '.', '.']] },
    ],
  },
  {
    id: 10,
    name: '橱窗大师',
    tip: '最终关：多层、多柜、还有锁柜，清空全部甜品吧。',
    shelves: [
      { layers: [['chocolate', 'candy', 'icecream'], ['chocolate', 'candy', 'icecream'], ['lollipop', 'lollipop', 'chocolate']] },
      { layers: [['icecream', 'chocolate', 'candy'], ['candy', 'icecream', 'lollipop']] },
      { layers: [['candy', 'lollipop', '.'], ['icecream', 'chocolate', '.']] },
      { layers: [['lollipop', 'lollipop', 'candy']] },
      { layers: [['chocolate', 'icecream', '.']] },
      { lockedUntil: 3, layers: [['donut', 'donut', 'donut']] },
      { layers: [['.', '.', '.']] },
    ],
  },
]

for (const level of LEVELS) {
  assertLevelValid(level)
}

export function getLevel(id: number): LevelDef {
  return LEVELS.find((level) => level.id === id) ?? LEVELS[0]
}
