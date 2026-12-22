# Sweet Sorting · 货架三消

React 复刻休闲游戏 **Sweet Sorting: Shelf Match 3**。拖动橱窗里的甜品，同一柜前排凑齐 3 个相同就会消除；前排清空后，后排藏着的甜品会推到前排。目标是清完全部物品。

## 本地运行

```bash
npm install
npm run dev
```

## 构建

```bash
npm run build
npm run preview
```

## 部署到 GitHub Pages

1. 把仓库推到 GitHub。
2. 打开 **Settings → Pages**，Source 选择 **GitHub Actions**。
3. 推送到 `main` 后，`.github/workflows/deploy.yml` 会自动构建并发布。

`vite.config.ts` 会在 GitHub Actions 中读取仓库名，把 `base` 设为 `/<repo>/`，因此项目站点可以正确加载静态资源。
