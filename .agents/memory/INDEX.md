# 决策索引

> 规则放 `AGENTS.md`（每个会话都加载）；**决策**放这里（只在相关场景被检索）。
> 被否决的决策也保留并标记 `denied`，防止下一个工具重新提出。

| 编号 | 决策 | 状态 | 文件 |
|---|---|---|---|
| ADR-001 | 社团功能不引入后端，复用 localStorage 与现有 Store/审计日志 | accepted | decisions/ADR-001.md |
| ADR-002 | 前端技术栈锁定 React 19 + TS + Vite + Tailwind 4，不引入第二个 UI 框架 | accepted | decisions/ADR-002.md |

状态取值：`proposed`（讨论中）→ `accepted`（已采纳）→ `superseded`（被 ADR-NNN 取代）｜ `denied`（已否决，保留备查）

新增决策：复制 `ADR-TEMPLATE.md` 为 `decisions/ADR-NNN.md`，填写后在上表追加一行。
