import type { SweetId } from './types'

export const SWEETS: Record<
  SweetId,
  { name: string; accent: string; plate: string }
> = {
  cupcake: { name: '纸杯蛋糕', accent: '#ff7aa2', plate: '#ffe1ea' },
  donut: { name: '甜甜圈', accent: '#f0a15a', plate: '#ffe8d2' },
  macaron: { name: '马卡龙', accent: '#7ec8b8', plate: '#dcf5ef' },
  cookie: { name: '曲奇', accent: '#c9844a', plate: '#f6e2cc' },
  icecream: { name: '冰淇淋', accent: '#8ec5ff', plate: '#e3f1ff' },
  cake: { name: '草莓蛋糕', accent: '#ef6b7b', plate: '#ffe0e4' },
  lollipop: { name: '棒棒糖', accent: '#c084fc', plate: '#f3e8ff' },
  chocolate: { name: '巧克力', accent: '#8b5a3c', plate: '#f0e0d4' },
  pudding: { name: '布丁', accent: '#f5c451', plate: '#fff3cc' },
  candy: { name: '水果糖', accent: '#fb7185', plate: '#ffe4e8' },
  strawberry: { name: '草莓', accent: '#e11d48', plate: '#ffe4ea' },
  waffle: { name: '华夫饼', accent: '#d97706', plate: '#ffedd5' },
}
