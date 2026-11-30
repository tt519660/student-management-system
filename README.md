# 学苑 · 高校学生管理系统

基于 Vite、React 和 TypeScript 构建的高校学生管理系统，采用前后端分离架构，集成 LLM 智能增强能力，覆盖学籍管理、组织管理、课程管理、选课、课表、校园社团与数据报表等场景。后端为可选项：未启动时前端自动使用 localStorage 演示数据，不影响本地体验。

## 系统架构

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           客户端 (React SPA)                             │
│                                                                         │
│   教务管理 · 组织与学籍 · 课程与开课 · 选课中心 · 课表 · 校园社团          │
│   统计报表 · 智能问答助手                                                │
│                                                                         │
└─────────────────────────────────┬───────────────────────────────────────┘
                                   │ HTTPS
┌─────────────────────────────────▼───────────────────────────────────────┐
│                        智能增强层 (AI Layer)                             │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │  LLM 服务 (OpenAI GPT)                                          │  │
│  │  ├── 智能问答助手：系统使用问题解答                                │  │
│  │  ├── 报表智能解读：数据分析与洞察生成                              │  │
│  │  └── 选课智能推荐：基于规则 + LLM 的课程推荐                      │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│  ┌─────────────────────┐  ┌─────────────────────┐                      │
│  │ recommend.ts        │  │ llm.ts              │                      │
│  │ 推荐引擎（高内聚）    │  │ LLM API 封装        │                      │
│  └─────────────────────┘  └─────────────────────┘                      │
└─────────────────────────────────┬───────────────────────────────────────┘
                                   │
┌─────────────────────────────────▼───────────────────────────────────────┐
│                           网关层 (Gateway)                               │
│            负载均衡 (Nginx/SLB) + 限流 + 灰度 + 静态加速                 │
└─────────────────────────────────┬───────────────────────────────────────┘
                                   │
         ┌─────────────────────────┼─────────────────────────┐
         │                         │                         │
 ┌───────▼────────┐      ┌────────▼───────┐      ┌──────────▼─────────┐
 │  FastAPI       │      │  FastAPI       │      │  FastAPI           │
 │  Auth + User   │      │  Core + 选课    │      │  Report + 日志      │
 │  认证/权限/会话  │      │  业务核心逻辑    │      │  统计/导出/审计      │
 └───────┬────────┘      └────────┬───────┘      └──────────┬─────────┘
         │                        │                         │
         └────────────────────────┼─────────────────────────┘
                                  │
 ┌────────────────────────────────▼───────────────────────────────────────┐
 │                      消息队列 (Celery + Redis)                          │
 │                      选课异步处理 + 削峰填谷                              │
 └────────────────────────────────┬───────────────────────────────────────┘
                                  │
         ┌────────────────────────┼─────────────────────────┐
         │                        │                         │
 ┌───────▼────────┐      ┌────────▼───────┐      ┌──────────▼─────────┐
 │  PostgreSQL    │      │  Redis         │      │  Elasticsearch     │
 │  主从读写分离    │      │  缓存+锁+队列   │      │  日志+全文检索       │
 └────────────────┘      └────────────────┘      └────────────────────┘
```

客户端的校园社团页面位于 `src/pages/Clubs.tsx`，成员加入/退出规则集中在 `src/lib/clubs.ts`。

### 模块依赖关系（高内聚低耦合）

```
┌─────────────────────────────────────────────────────────────────┐
│                         页面层 (Pages)                           │
│  Dashboard │ SelectCourses │ Reports │ Clubs │ ...               │
└───────┬────────────┬──────────────┬─────────────────────────────┘
        │            │              │
        │    ┌───────▼──────┐      │
        │    │ CourseRecommend │    │
        │    │ 推荐组件(低耦合) │    │
        │    └───────┬──────┘      │
        │            │              │
┌───────▼────────────▼──────────────▼─────────────────────────────┐
│                        组件层 (Components)                       │
│  ui.tsx │ Layout │ AiAssistant │ CourseRecommend                 │
└───────┬────────────────────────┬───────────────────────────────┘
        │                        │
┌───────▼───────────────────────▼─────────────────────────────────┐
│                         服务层 (Lib)                              │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌────────────┐ │
│  │ store.tsx   │ │ recommend.ts│ │ llm.ts      │ │ api.ts     │ │
│  │ 全局状态     │ │ 推荐引擎     │ │ LLM封装     │ │ 后端API    │ │
│  │ (高内聚)     │ │ (高内聚)     │ │ (高内聚)     │ │ (高内聚)    │ │
│  └─────────────┘ └─────────────┘ └─────────────┘ └────────────┘ │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐                 │
│  │ clubs.ts    │ │ enrollment  │ │ seed.ts     │                 │
│  │ 社团规则     │ │ 选课规则     │ │ 演示数据     │                 │
│  └─────────────┘ └─────────────┘ └─────────────┘                 │
└─────────────────────────────────────────────────────────────────┘
```

社团功能与选课推荐类似，以页面 + 独立规则模块的形式接入，保持低耦合。

### 技术选型

| 层级 | 技术 | 说明 |
|------|------|------|
| 前端框架 | React 19 + TypeScript 6 + Vite 8 | SPA 单页应用 |
| UI 样式 | Tailwind CSS 4 | 原子化 CSS + 自定义主题 |
| 路由 | React Router 7 | 页面路由与角色守卫 |
| 图标 | lucide-react | 界面图标 |
| 本地存储 | localStorage / sessionStorage | 演示数据与登录会话 |
| AI 增强 | OpenAI GPT-4o-mini | 智能问答/报表解读/课程推荐 |
| 后端 | Python 3.12 + FastAPI | 异步高性能框架（可选） |
| 数据库 | PostgreSQL 16 | 主从读写分离 |
| 缓存 | Redis 7 | 分布式锁 + 名额缓存 |
| 任务队列 | Celery + Redis | 选课削峰填谷 |
| 部署 | Docker + K8s / Netlify | 弹性伸缩与静态站点托管 |

### AI 智能增强

| 功能 | 模块 | 说明 |
|------|------|------|
| 智能问答助手 | `AiAssistant.tsx` + `llm.ts` | 浮窗对话，解答系统使用问题 |
| 报表智能解读 | `Reports.tsx` + `llm.ts` | AI 分析数据，生成洞察报告 |
| 选课智能推荐 | `CourseRecommend.tsx` + `recommend.ts` | 基于专业/时间/容量的课程推荐 |

**设计原则：**
- **高内聚**：`recommend.ts`、`llm.ts`、`clubs.ts` 独立封装，不依赖 UI
- **低耦合**：组件通过 Props/回调通信，可独立复用或移除

### 高可用设计（选课高峰）

- **分布式锁**：Redis SET NX 防止同一课程超卖
- **三重校验**：Redis DECR → PostgreSQL 唯一索引 → 乐观锁
- **限流熔断**：单用户 1次/秒，全局 10000 QPS
- **读写分离**：查询走从库，写入走主库
- **弹性伸缩**：HPA 根据 CPU 自动扩容（4→32 pods）

### 选课核心流程

```
学生点击选课
     │
     ▼
┌─────────────────────────────┐
│ 1. JWT 认证 + 限流           │  网关校验身份，单用户 1次/秒
└────────────┬────────────────┘
             ▼
┌─────────────────────────────┐
│ 2. 获取分布式锁              │  Redis SET NX 锁 offering_id
│    (SET NX EX 3)            │  同一教学班串行处理
└────────────┬────────────────┘
             ▼
┌─────────────────────────────┐
│ 3. Redis 缓存校验            │
│    - 已选？→ 拒绝            │  SISMEMBER 学生已选集合
│    - 时间冲突？→ 拒绝         │  内存计算冲突检测
│    - 名额不足？→ 拒绝         │  DECR 原子扣减名额
└────────────┬────────────────┘
             ▼
┌─────────────────────────────┐
│ 4. 写入 PostgreSQL           │  INSERT ... ON CONFLICT
│    唯一索引兜底防重复          │  DO NOTHING
└────────────┬────────────────┘
             ▼
┌─────────────────────────────┐
│ 5. 更新缓存 + 释放锁 + 返回   │
└─────────────────────────────┘
```

**防超卖三重保障：**

| 顺序 | 机制 | 作用 |
|------|------|------|
| 第一道 | Redis `DECR` 原子操作 | 高并发下快速拦截 |
| 第二道 | PostgreSQL 唯一索引 `uk_student_offering` | 防止重复选课 |
| 第三道 | 乐观锁 `WHERE enrolled_count < capacity` | 最终一致性兜底 |

## 功能列表

### 核心功能
- 角色登录：教务管理员、教师、学生
- 学生信息与学籍管理
- 院系、专业与组织架构管理（支持新增、编辑、删除、级联清理）
- 学期管理：设置选课时间窗口与当前学期
- 课程与开课管理（支持新增、编辑、删除）
- 学生选课与课程安排（容量校验、时间冲突检测）
- 教师可查看授课学生名单
- 教师课表、学生课表与个人资料
- 校园社团管理：社团增删改、成员加入/退出、名额与状态校验
- 数据看板与统计报表（CSV 导出）
- 操作审计日志（支持筛选）
- 本地演示数据初始化与重置

### AI 智能增强
- 智能问答助手：右下角浮窗，解答系统使用问题
- 报表智能解读：一键生成数据分析洞察
- 选课智能推荐：基于规则引擎的课程匹配推荐（匹配分 0-100）

### 界面
- 深绿色侧栏与浅色工作区构成桌面端管理布局，登录页采用分栏视觉设计
- 移动端将主导航改为可横向浏览的导航栏，并压缩工作台统计信息布局
- 登录后按管理员、教师或学生展示差异化工作台与功能入口
- 页面数据来自项目内置演示数据；界面操作与数据状态由 React store 管理

### 删除安全
- 所有删除操作二次确认弹窗
- 级联清理关联数据（学院→专业→班级→学生）

## 项目介绍动画

![项目介绍动画](promo-video/preview.gif)

`promo-video/` 是基于 [Remotion](https://remotion.dev)（React 编程式视频）制作的项目介绍展示动画，规格为 1920×1080、30fps、约 19 秒，包含开场、技术栈、核心功能、角色介绍与结尾 5 个场景。[高清 MP4 版本](https://github.com/tt519660/student-management-system/releases/tag/demo-assets)托管在 Release 中，不占用仓库体积。

```bash
cd promo-video
npm install
npm run dev    # 启动 Remotion Studio 预览
```

启动后在浏览器打开 `http://localhost:3000/StudentIntro` 即可交互式预览；每个场景也在 Studio 的 Scenes 文件夹中单独注册，可独立编辑。导出 MP4：

```bash
npx remotion render
```

## 前置依赖

- Node.js 20 或更高版本
- npm 10 或更高版本
- Python 3.12（仅运行可选后端时需要）

## 快速启动

### 前端

```bash
git clone https://github.com/tt519660/student-management-system.git
cd student-management-system
npm install
npm run dev
```

启动后，打开终端中显示的本地地址，通常为 `http://localhost:5173`。

### 后端（可选）

```bash
cd backend
pip install -r requirements.txt
python main.py
```

后端运行在 `http://127.0.0.1:8000`，API 文档见 `http://127.0.0.1:8000/docs`。

> 后端未启动时，前端自动使用本地 localStorage 数据，不影响使用。

### 静态部署

仓库根目录的 `netlify.toml` 已配置构建命令 `npm run build`、发布目录 `dist`，以及 SPA 的 `/* → /index.html` 回退规则，可直接将前端部署为静态站点。

### 生产构建与检查

```bash
npm run build    # 类型检查 + 生产构建
npm run preview  # 本地预览构建产物
npm run lint     # Oxlint 代码检查
```

## 演示账号

所有演示账号的密码均为 `123456`。登录页提供账号快捷填入与「重置演示数据」入口。

| 角色 | 账号 | 可访问页面 |
| --- | --- | --- |
| 教务管理员 | `admin` | 全部功能 |
| 教师 | `T10001` | 工作台、开课管理、课表、校园社团 |
| 学生 | `2024010101` | 工作台、选课中心、课表、校园社团、个人档案 |

> 演示数据保存在浏览器 `localStorage`，登录会话保存在 `sessionStorage`。清除站点数据或换浏览器时不会自动同步。

## 代码示例

启动开发服务器：

```bash
npm run dev
```

在 React 组件中读取当前用户：

```tsx
import { useStore } from './lib/store';

export function UserGreeting() {
  const { user } = useStore();

  return <p>你好，{user?.displayName ?? '访客'}</p>;
}
```

校验学生能否加入社团：

```ts
import { canJoinClub } from './lib/clubs';
import { useStore } from './lib/store';

// const { db } = useStore();
// const error = canJoinClub(db, studentId, clubId);
// if (error) console.warn(error);
```

## 项目目录

```text
student-management-system/
├── backend/                    # Python 后端（FastAPI，可选）
│   ├── main.py                 # 后端入口
│   ├── test_data.js            # 测试数据
│   └── requirements.txt        # Python 依赖
├── docs/                       # 产品文档（PRD）
├── openspec/                   # OpenSpec 变更规格（含社团管理提案）
├── promo-video/                # 项目介绍动画（Remotion）
├── public/                     # 静态资源
├── src/
│   ├── components/             # UI 组件（低耦合）
│   │   ├── ui.tsx              # 基础组件库
│   │   ├── Layout.tsx          # 布局与导航
│   │   ├── AiAssistant.tsx     # 智能问答助手
│   │   └── CourseRecommend.tsx # 选课推荐组件
│   ├── lib/                    # 服务层（高内聚）
│   │   ├── store.tsx           # 全局状态与 CRUD
│   │   ├── api.ts              # 后端 API 调用
│   │   ├── llm.ts              # LLM API 封装
│   │   ├── recommend.ts        # 选课推荐引擎
│   │   ├── enrollment.ts       # 选课规则
│   │   ├── clubs.ts            # 社团规则
│   │   ├── seed.ts             # 本地种子数据
│   │   └── utils.ts            # 工具函数
│   ├── pages/                  # 页面组件
│   │   ├── Dashboard.tsx       # 总览（按角色分化）
│   │   ├── Login.tsx           # 登录
│   │   ├── Organization.tsx    # 组织架构
│   │   ├── Students.tsx        # 学生学籍
│   │   ├── Teachers.tsx        # 教师档案
│   │   ├── Courses.tsx         # 课程库
│   │   ├── Terms.tsx           # 学期管理
│   │   ├── Offerings.tsx       # 开课管理
│   │   ├── SelectCourses.tsx   # 选课（含智能推荐）
│   │   ├── Schedule.tsx        # 课表
│   │   ├── Clubs.tsx           # 校园社团
│   │   ├── Reports.tsx         # 统计报表（含 AI 解读）
│   │   ├── Logs.tsx            # 操作日志
│   │   └── Profile.tsx         # 我的档案
│   ├── App.tsx                 # 应用路由与角色守卫
│   ├── types.ts                # TypeScript 类型定义
│   ├── index.css               # 全局样式与主题
│   └── main.tsx                # 应用入口
├── AGENTS.md                   # 开发与提交规范
├── netlify.toml                # 静态部署配置
├── .oxlintrc.json              # Oxlint 规则
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 配置说明

开发环境无需数据库即可运行，演示数据在首次启动时自动初始化。相关配置：

- `vite.config.ts`：开发服务器端口（默认 `5173`）
- `netlify.toml`：静态部署的构建命令、发布目录与 SPA 回退规则
- `.oxlintrc.json`：`npm run lint` 使用的检查规则
- 本地存储键：`asms-db-v1`（演示数据）、`asms-user`（会话）、`asms-db-remote`（后端数据标记）、`asms-clubs-migrated`（社团数据一次性迁移标记）

如需修改本地开发端口，可在 `vite.config.ts` 中配置：

```ts
import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
  },
});
```

## 开发规范

- 提交前执行 `npm run lint` 与 `npm run build`，通过后使用语义化提交信息（`feat:`、`fix:`、`docs:` 等）
- 新增页面需同步更新 `src/App.tsx` 路由与 `src/components/Layout.tsx` 导航
- 新增数据实体需同步更新 `src/types.ts`、`src/lib/store.tsx`、`src/lib/seed.ts`
- 删除操作需二次确认、级联清理关联数据并写入审计日志
- 在 worktree 中完成的改动需经用户验收后才可合并回主版本

详见 [AGENTS.md](AGENTS.md)，社团需求文档见 [openspec/changes/manage-clubs](openspec/changes/manage-clubs)。

更多产品说明见 [docs/PRD-学生管理系统.md](docs/PRD-学生管理系统.md)。

## License

本项目基于 [MIT License](https://opensource.org/licenses/MIT) 开源。
