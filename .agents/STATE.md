# 学苑 · 高校学生管理系统 - 项目状态（跨工具共享）

> 所有 AI 工具共享此文件。**开工必读，收工必写。**
> 每次更新时，必须同步修改下面这一行的时间与工具名。

更新时间: 2026-11-30 16:41 | 最后更新工具: WorkBuddy (接入) | 当前工具: (填入你的工具名)

## 当前目标

社团管理（manage-clubs）已实现并合并；下一阶段待定，候选：前后端整合（FastAPI 后端已存在但前端仍走 localStorage）或继续纯前端演示路线。

## 进度

- [x] 社团功能全量落地（数据模型 / Store / 路由页面 / 集成验证，见 `openspec/changes/manage-clubs/tasks.md`，全部完成）
- [x] 旧版 UI 重设计与 localStorage 迁移（见 git log: c75296b 合并）
- [x] README 更新（社团管理、技术栈、部署说明）
- [x] 多工具上下文统一接入（AGENTS.md 会话协议、.agents/ 状态层、CLAUDE.md / CODEBUDDY.md 派生、技能目录链接）
- [ ] openspec/changes/manage-clubs 变更归档（功能已完成，规格尚未移入 archive）
- [ ] 决定后端整合路线：backend/main.py（FastAPI + JWT）是否接入前端，还是维持"无后端"演示定位

## 已定决策（不要推翻）

- 社团功能不引入后端、不引入新依赖，复用 localStorage 与现有 Store/审计日志（见 ADR-001，源自 openspec design.md）
- 新增页面需同步更新 App.tsx 路由与 Layout.tsx 导航；新增实体需同步 types.ts / store.tsx / seed.ts（见 AGENTS.md）

## 阻塞与问题

- `backend/main.py` 中 `SECRET_KEY` 为硬编码默认值（"your-secret-key-change-in-production"），接入生产前必须改为环境变量。
- `backend/` 已存在但前端未使用，AGENTS.md 中"数据持久化：localStorage（无后端）"的描述与现状有偏差，整合路线定了之后需同步更新。

## 交接区（给下一个工具）

- 试过但失败: 无记录。
- 下一步建议: 先和用户确认后端整合路线，再动代码。若继续纯前端路线，考虑把 manage-clubs 归档（openspec 有 archive 机制）；若走整合路线，从认证对接（JWT + 登录态替换 localStorage 用户）入手，先读 `backend/main.py` 与 `docs/PRD-学生管理系统.md`。
- 环境变化: 本次接入新增了 AGENTS.md 会话协议章节、`.agents/`、`CLAUDE.md`、`CODEBUDDY.md`、`.github/workflows/agents-context.yml`、`.gitignore` 标记块与 4 个技能目录链接（链接不入库），均未提交，等待验收。
