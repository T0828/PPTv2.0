# 电器控制交互式教学网页

本项目以《第二章》PPT中的电器控制知识点和原始电路图为基础，将元件说明、电气联系和电机正反转逻辑整合为可交互网页。用户可在原图上点击断路器、开关和按钮，查看元件属性、关联元件、串并联关系及其对电路状态的影响；当逻辑条件满足时，电机周围的环形箭头会按实际方向显示正转或反转。

## 主要功能

- 按知识点切换 PPT 原始电路图及侧栏说明
- 在原图上悬停、点击元件交互点
- 手动闭合或断开断路器、开关和按钮
- 显示元件属性、连接关系、相互影响与原因
- 用精确连接到元件中心的虚线呈现关联关系
- 根据互锁和保护逻辑实时判断电机正转、反转或停止
- 用方向一致的环形箭头直观表示电机运行状态
- 为16张交互电路图建立独立支路模型，不同支路使用固定颜色
- 根据断路器、按钮、互锁、保护和运行阶段实时点亮或熄灭支路
- 以“宽光晕＋实色核心线”完整呈现当前导通支路，并在侧栏同步列出实际导通链路
- 启动类电路可视化启动、过渡与全压阶段，制动类电路显示制动支路
- 全部彩色支路使用原图1200×900坐标系，缩放时与原线路同步变化
- 电机环形标识采用双箭头、加粗边线和增强光晕，箭头方向与电机实际正反转一致
- 预加载所有电路图片，提高知识点切换响应速度
- 响应式布局，支持常见桌面和移动端浏览器

## 技术栈

- React 19
- TypeScript 5
- Vinext / Vite
- Cloudflare Worker 运行适配
- 原生 CSS 与 SVG 交互覆盖层

## 本地运行

环境要求：Node.js `22.13.0` 或更高版本，推荐 pnpm 10。

```bash
corepack enable
pnpm install
pnpm dev
```

启动后访问终端提示的本地地址，通常为 `http://localhost:3000`。

## 构建与检查

```bash
pnpm build
pnpm lint
```

`pnpm test` 当前等同于执行生产构建，用于确认项目能够完整编译。仓库已包含 GitHub Actions 工作流，每次推送到 `main` 分支或创建 Pull Request 时都会自动安装依赖并构建。

## 上传到 GitHub

### 网页方式

1. 在 GitHub 新建一个空仓库，不要预先生成 README 或许可证。
2. 解压本项目 ZIP。
3. 在仓库页面选择 **Add file → Upload files**。
4. 上传解压后目录内的全部文件和文件夹，而不是上传 ZIP 文件本身。
5. 填写提交说明并点击 **Commit changes**。

### Git 命令方式

在解压后的项目根目录执行：

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

## 目录说明

```text
app/                 页面、组件与交互逻辑
build/               Vinext 构建插件
public/circuits/     PPT 电路图及网页图片资源
worker/              Cloudflare Worker 入口
.github/workflows/   GitHub 自动构建检查
.openai/             Sites/Vinext 托管配置（不含原发布项目 ID）
```

## 部署说明

这个仓库可以直接作为 GitHub 源码仓库使用，但它是 Vinext/Worker 应用，并非纯静态站点，因此不能仅通过打开 GitHub Pages 就获得完整运行效果。部署时应选择支持 Node.js 构建或 Cloudflare Worker 的平台，并使用 `pnpm build` 作为构建命令。

## 素材与授权

项目未附加开源许可证。PPT 原始电路图的使用和再分发限制见 [NOTICE.md](NOTICE.md)。若准备将仓库设为公开，请先确认相关教学素材的授权范围。
