import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages 项目站点地址为 https://<user>.github.io/<repo>/
// Actions 里会注入 GITHUB_REPOSITORY=owner/repo，本地开发仍走根路径。
const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1]

export default defineConfig({
  plugins: [react()],
  base: repoName ? `/${repoName}/` : '/',
})
