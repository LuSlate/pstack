[English](./README.md) | **简体中文**

> **Antigravity 独立移植版 `pstack`**
>
> 同步自 [`cursor/plugins/pstack`](https://github.com/cursor/plugins/tree/main/pstack)（`6e5454d3`），并针对 Google Antigravity 完成了原生适配：
> - 原生 Antigravity 插件清单（[`plugin.json`](./plugin.json)）与内置图标（`assets/logo.png`）
> - Antigravity 工具与路径映射适配器（[docs/harness/antigravity.md](./docs/harness/antigravity.md)），已自动挂载到所有引用 Cursor 术语的 skills
> - 修复 [`agents/poteto-agent.md`](./agents/poteto-agent.md)（改为 Antigravity 合法的 `model: pro` 与插件路径查找规则）
>
> **在 Antigravity 中一键安装：**
> ```bash
> agy plugin install https://github.com/LuSlate/pstack
> ```
>
> **同步上游更新：**
> ```bash
> node scripts/sync-upstream.mjs
> ```

---

# pstack

我是 [poteto](https://x.com/poteto)。我不是总裁或 CEO，但在 Meta、Netflix 和 Cursor 处理过数百万行代码，同时也是 React 核心团队成员，参与构建和维护 React Compiler。

越来越多人觉得 AI 写出了太多凑数代码（slop），我完全同意。我不想像带二十个敷衍写手那样堆代码量——没有质量的吞吐毫无意义。**想跑得快，先要钻得深。**

**`pstack` 就是我的答案。** 这里收录了我在 Cursor 日常用来交付高质量代码的同一套 skills，把 AI 变成一支真正的工程团队。它的目标不是最大化代码行数，恰恰相反——`pstack` 帮你写出**更少、但质量更高**的代码。

**`pstack` 让你放心并行。** 当你能让单个代理把一件事做深、产出可验证的高质量代码时，你才能真正放心地多开并行——用 `/poteto-mode` 启动多个代理，放心它们会遵循严谨的工程原则。

**多模型协作，取各家之长。** 每个前沿模型都有各自的长短板，`pstack` 中的许多工作流（如 `/arena`、`/interrogate`）都会利用多模型协同评审，把不同模型的优势发挥出来。

欢迎 Fork、改进并改造成你自己的工作流！

## 安装

### Antigravity（推荐）

从命令行直接安装本仓库：

```bash
agy plugin install https://github.com/LuSlate/pstack
```

或克隆到本地目录后安装：

```bash
git clone https://github.com/LuSlate/pstack.git
agy plugin install ./pstack
```

安装完成后**新开一个对话**即可生效。后续如需同步上游 `cursor/plugins` 的最新 `pstack`，在仓库根目录执行：

```bash
node scripts/sync-upstream.mjs
agy plugin install .
```

<details>
<summary>上游 Cursor / Claude Code 安装参考</summary>

- **Cursor**：在对话中输入 `/add-plugin pstack`
- **Claude Code**：
  ```bash
  /plugin marketplace add cursor/plugins
  /plugin install pstack@cursor-plugins
  ```

</details>

## 快速开始

只需要两步：

1. 新开对话运行 [`/setup-pstack`](./skills/setup-pstack/SKILL.md)，选择推理预算和各角色对应的模型（在 Antigravity 中会写入全局规则 `~/.gemini/config/rules/pstack-models.md`）。
2. 做任何需要严谨质量的工程任务时，在任务前加上 [`/poteto-mode`](./skills/poteto-mode/SKILL.md)。

刚上手？可以按顺序读一读 [pstack 完整入门指南](./docs/guide/README.md)，它会带你从配置、写 Prompt 一路走到实跑验证与夜间无人值守任务。拿不准该用哪个 skill？直接问 [`/poteto-help`](./skills/poteto-help/SKILL.md)。

> **Antigravity `/setup-pstack` 配置小贴士**
>
> Antigravity 子代理工具 `invoke_subagent` 的 `Model` 参数目前接受档位别名（`inherit`、`pro`、`flash`、`flash_lite`）以及 Gemini 系列显示名（如 `Gemini Neon (XHigh)`、`Gemini Neon (High)`、`Gemini Carbon (High)` 等），**不接受 Cursor 风格的 `claude-*` slug**。
> - 日常推荐选 **`medium` 推理预算**，并将 `bug-fix`、`perf-issue`、`arena cross-judge pool` 调为 `Gemini Neon (XHigh)`，评审面板用 `Gemini Neon (XHigh), Gemini Carbon (High)`（如果主对话使用 Claude，可在面板中加入 `inherit-parent` 实现跨厂商评审）。
> - 运行 `/setup-pstack` 结束后会询问是否生成项目级验证技能，如果当前只是做全局配置直接选跳过即可，进入具体业务仓库再按需生成。

## 核心用法：只管用 [`/poteto-mode`](./skills/poteto-mode/SKILL.md)

不需要背 60 个 skill 的名字。在任务开头调用 [`/poteto-mode`](./skills/poteto-mode/SKILL.md)，写清楚**目标**和**验收标准**，它会：

1. 自动匹配最合适的 [Playbook](./skills/poteto-mode/playbooks/)，并把步骤写入任务清单；
2. 随着步骤推进自动路由调用其他 skills（`why`、`architect`、`arena`、`swarm`、`interrogate`、`unslop`、`no-comments`、`tdd` 及 24 条工程原则）和 `poteto-agent` 子代理；
3. 输出去水、面向使用者和维护者的严谨报告。

示例：

```text
/poteto-mode 这个 PR 有个隐蔽 Bug：空闲状态下滚动位置每 750ms 漂移一次。先复现，再定位根因修复并验证。
```

```text
/poteto-mode 我要睡觉了。把这组堆叠 PR 全部合入，即使 CI 偶发抖动也处理掉，明早起来要看到全部合并完成。
```

<details>
<summary>内置的 22 套 Playbooks</summary>

| Playbook | 适用场景 |
|---|---|
| [investigation](./skills/poteto-mode/playbooks/investigation.md) | 只读调研：某个模块怎么工作、当初为什么这么设计、某个判断是否站得住脚。 |
| [bug-fix](./skills/poteto-mode/playbooks/bug-fix.md) | 先稳定复现缺陷，追查根因，修复并给出运行态实证。 |
| [perf-issue](./skills/poteto-mode/playbooks/perf-issue.md) | 对已测得的性能瓶颈做 Profile 分析，并相对基线证明优化有效。 |
| [hillclimb](./skills/poteto-mode/playbooks/hillclimb.md) | 针对单一指标持续科学爬坡：提出假设、前后实测、每次有效提升单独提交。 |
| [runtime-forensics](./skills/poteto-mode/playbooks/runtime-forensics.md) | 通过插桩诊断线上/运行态异常（内存泄漏、空闲 CPU 飙升、画面闪烁等）。 |
| [trace-forensics](./skills/poteto-mode/playbooks/trace-forensics.md) | 分析已采集的性能/采样产物（cpuprofile、trace、spindump、heap snapshot）。 |
| [feature](./skills/poteto-mode/playbooks/feature.md) | 新增或变更功能行为，先确立核心数据结构与形态。 |
| [refactoring](./skills/poteto-mode/playbooks/refactoring.md) | 保持外部行为完全不变的结构重构。 |
| [prototype](./skills/poteto-mode/playbooks/prototype.md) | 低成本快速搭建一次性原型，用实际观测结果拍板设计分歧。 |
| [visual-parity](./skills/poteto-mode/playbooks/visual-parity.md) | 两种实现之间的像素级 UI 一致性对齐。 |
| [authoring-a-skill](./skills/poteto-mode/playbooks/authoring-a-skill.md) | 编写或修改 `SKILL.md`。 |
| [eval](./skills/poteto-mode/playbooks/eval.md) | 以盲测方式评估 skill 或 prompt 改动对代理行为的真实影响。 |
| [babysit](./skills/poteto-mode/playbooks/babysit.md) | 护航 PR 或堆叠 PR 直到可合并状态：解冲突、回应评审意见、把 CI 跑绿。 |
| [shipping](./skills/poteto-mode/playbooks/shipping.md) | 独立验证已变绿的 PR 栈，并按自底向上顺序安全合入。 |
| [autonomous-run](./skills/poteto-mode/playbooks/autonomous-run.md) | 无人值守持续推进长任务直到满足完成条件。 |
| [autopilot-full](./skills/poteto-mode/playbooks/autopilot-full.md) | 并行推进多个独立 PR 直至合并，每个 PR 专人负责，每次改动都重新验证。 |
| [autopilot-stack](./skills/poteto-mode/playbooks/autopilot-stack.md) | 不自动合并的 `autopilot-full`：构建并验证所有 PR，交由人工审阅合入。 |
| [session-pickup](./skills/poteto-mode/playbooks/session-pickup.md) | 接手并继续前一个代理未完成的工作。 |
| [pause-safely](./skills/poteto-mode/playbooks/pause-safely.md) | 干净地挂起进行中的工作，方便后续无缝恢复。 |
| [multi-phase-plan](./skills/poteto-mode/playbooks/multi-phase-plan.md) | 跨阶段或需要拆分为堆叠 PR 的复杂工程规划（只出方案不直接改代码）。 |
| [worktree-cleanup](./skills/poteto-mode/playbooks/worktree-cleanup.md) | 安全清理已合并或废弃的 git worktree 和过期 iOS 模拟器以回收磁盘。 |
| [opening-a-pr](./skills/poteto-mode/playbooks/opening-a-pr.md) | 整理小而有序的提交、按 Conventional Commits 写标题与简报式 PR 描述（其他 Playbook 结尾自动调用）。 |

</details>

> **在 Antigravity 中使用的注意点：**
> - `/poteto-mode` 单次调用作用于当前任务；切换新任务时重新带上 `/poteto-mode` 即可。
> - 需要长时间无人值守自动推进时，可配合 Antigravity 内置的 `/goal` 命令（对应 Cursor 的 `/loop`）。
> - `pstack` 内含的 `swarm` skill 与 Antigravity 内置 `/swarm` 同名；如果要调用 `pstack` 的并行切片/赛马 skill，请在指令里写明“使用 `pstack` 的 `swarm` skill”。

## Skills 速查

绝大多数 skill 都会在 `/poteto-mode` 执行到对应步骤时自动触发；当你只想单独调用某一项能力时，可直接触发：

```text
/how 我们是怎么取消后台任务的？查询待取消任务列表时有没有 N+1 问题？
```

```text
/interrogate 严格审查当前分支的所有改动，只保留能跑出复现证据的真问题。
```

<details>
<summary>全部常用 Skills（36 个）</summary>

| Skill | 什么时候用 |
|---|---|
| [`/poteto-mode`](./skills/poteto-mode/SKILL.md) | 所有非平凡工程任务的默认主入口。 |
| [`/poteto-help`](./skills/poteto-help/SKILL.md) | 刚上手或不确定该用哪个 skill / playbook / 原则时；只给建议与可直接复制的 prompt，不会直接动手消耗 token。 |
| [`/in-your-own-words`](./skills/in-your-own-words/SKILL.md) | 动工前让代理先用自己的话复述你的目标与问题，确认理解无偏差。 |
| [`/sharpen`](./skills/sharpen/SKILL.md) | 发送前打磨你的 prompt，让它更深刻而非更啰嗦；返回改写后的 prompt，不直接执行任务。 |
| [`/reframe`](./skills/reframe/SKILL.md) | 说不清自己在做什么时，结合代码与表述提炼领域专业术语与跨领域类比，并重写需求描述。 |
| [`/how`](./skills/how/SKILL.md) | 梳理某个子系统当前是如何运行的。 |
| [`/why`](./skills/why/SKILL.md) | 从提交记录与 PR 讨论中查清某段代码当初为何这样设计，明确区分史料证据与推断。 |
| [`/recall`](./skills/recall/SKILL.md) | 恢复你最近在某个主题上的历史上下文，整理成精炼的当前状态简报。 |
| [`/ketchup`](./skills/ketchup/SKILL.md) | 总结本次对话自你上次发言以来的所有进展，并清晰列出每一项等你拍板的事项。 |
| [`/ketchup-video`](./skills/ketchup-video/SKILL.md) | 将 `/ketchup` 的进展汇总制作成带字幕的幻灯片短视频，并在下方附上待决策列表。 |
| [`/blast-radius`](./skills/blast-radius/SKILL.md) | 评估一处看似很小的改动可能波及哪些模块，并用实际运行结果证明它安全的依据。 |
| [`/architect`](./skills/architect/SKILL.md) | 写跨模块/跨函数边界的代码前，先定好调用方式、类型定义与模块形态。 |
| [`/arena`](./skills/arena/SKILL.md) | 让 N 个并行代理针对同一份需求各自产出方案，交叉评判后融合各家最优部分。 |
| [`/swarm`](./skills/swarm/SKILL.md) | 将任务切片或赛马分发给 N 个并行 worker，汇总输出一份统一报告。 |
| [`/interrogate`](./skills/interrogate/SKILL.md) | 多模型对抗式 Code Review：专门尝试攻破你的改动，只保留有命令运行实证的问题。 |
| [`/automate-me`](./skills/automate-me/SKILL.md) | 挖掘你的历史对话记录，生成属于你自己的 `<your-name>-mode` 路由 skill。 |
| [`/make-bot-ui`](./skills/make-bot-ui/SKILL.md) | 搭建通过 Webhook 唤醒 Grok Bot 的页面或控制台（含 sender-key 与 Tailscale 配置）。 |
| [`/setup-pstack`](./skills/setup-pstack/SKILL.md) | 检测可用模型、设置推理预算，并将各角色模型配置写入全局规则文件。 |
| [`/reflect`](./skills/reflect/SKILL.md) | 长任务完成后复盘经验教训，提炼为可复用的 skill 改进项。 |
| [`/correct`](./skills/correct/SKILL.md) | 针对你反复纠正的同类错误，按“架构 → 类型/Lint/CI → 测试 → 文档”优先级从根源固化约束。 |
| [`/no-prose`](./skills/no-prose/SKILL.md) | 瘦身面向 AI 的冗长文档/规则/skill：能用代码、类型、Lint、测试强制的转成硬约束，清理死文案并通过盲测消融删掉无效文字。 |
| [`/teach`](./skills/teach/SKILL.md) | 结合 `/how` 与 `/why`，配合循序渐进的图示把改动或子系统真正讲懂。 |
| [`/tdd`](./skills/tdd/SKILL.md) | 有低成本本地测试路径时，先写稳定复现的失败测试，再实现修复。 |
| [`/benchmark-checklist`](./skills/benchmark-checklist/SKILL.md) | 汇报或依据性能基准数据做决策前，逐项核查瓶颈、误差、重复性与端到端相关性。 |
| [`/no-comments`](./skills/no-comments/SKILL.md) | 提审前调用 `Comment Sicko` 清理多余注释，修复可接受的发现，并把合理约束转为代码结构。 |
| [`/typescript-best-practices`](./skills/typescript-best-practices/SKILL.md) | 阅读或编写 TypeScript 时落地严格的类型系统纪律。 |
| [`/figure-it-out`](./skills/figure-it-out/SKILL.md) | 内置 Playbook 都不完全贴合时，为复杂任务定制一套严谨、可审计的执行方案。 |
| [`/show-me-your-work`](./skills/show-me-your-work/SKILL.md) | 将任务过程中的关键决策记录为可提交审阅的 TSV 日志。 |
| [`/create-verification-skill`](./skills/create-verification-skill/SKILL.md) | 为项目生成一个端到端真机/实跑验证 skill（含功能地图），像真实用户一样操作应用并留存证据。 |
| [`/maintain-verification-skill`](./skills/maintain-verification-skill/SKILL.md) | 当应用演化导致验证 skill 的功能地图漂移时，同步校验并修正。 |
| [`/create-formal-verification-skill`](./skills/create-formal-verification-skill/SKILL.md) | 针对单测难以触达的竞态、重试、状态机、解析器或 unsafe 代码，用 TLA+ / Lean 4 / 验证器生成项目级形式化验证 skill。 |
| [`/maintain-formal-verification-skill`](./skills/maintain-formal-verification-skill/SKILL.md) | 被形式化验证覆盖的代码变更后，同步模型与属性并判断失败是模型漂移还是真实 Bug。 |
| [`/statechart`](./skills/statechart/SKILL.md) | 检查 TLA+ 模型或 Lean 4 证明并绘成 Mermaid 状态图，标注每处违例或未证缺口的最短反例路径。 |
| [`/unslop`](./skills/unslop/SKILL.md) | 清理文档和回复中的“AI 味”套话与废话。 |
| [`/bro`](./skills/bro/SKILL.md) | 用不带黑话的大白话把上一条回复重新讲一遍。 |
| [`/technical-writing`](./skills/technical-writing/SKILL.md) | 按分层技术写作标准（Diátaxis + Google 开发者文档风格 + STE + Global English）撰写文档、RFC、README、PR 描述和提交信息。 |

</details>

<details>
<summary>常用示例 Prompt 速查</summary>

```text
修 Bug:            /poteto-mode 这个 PR 空闲时每 750ms 滚动漂移一次。先复现，再修复并验证。
性能调优:           /poteto-mode 即使做了虚拟列表，大列表加载仍要 1-2 秒。跑一次 CPU trace 告诉我真正原因。
新功能:            /poteto-mode 在 feature flag 后面实现这个小功能，并端到端证明它真的能工作。
多方案原型:         /poteto-mode 为 Markdown 渲染器做两个原型方便我对比，每个方案单开一个子代理。
多阶段规划:         /poteto-mode 规划把这套模块抽离开源的步骤：不能泄露内部信息，先给我看依赖图和分阶段 PR 计划。
过夜自动跑:         /poteto-mode 我去睡了。把这组 PR 栈合进去，CI 偶发挂掉也要修好，明早要全部绿灯合并。
护航 PR:           /poteto-mode check on pr 123. 还有哪些阻塞项没解决？
查原理:            /how 我们是怎么取消运行的？查找待取消列表有没有 N+1 查询？
查历史原因:         /why 这个 feature flag 到现在还没打开？
架构先行:           先把这套埋点设计成高信噪比、无误报的方案，先用 /architect 定形态再写代码。
方案赛马:           /arena 把我的需求原样送进竞技场，我想对比多个模型的方案再融合。
并行扫描:           使用 pstack 的 swarm skill 检查 packages/ 下每个包的 check.sh，每个包一个 worker，汇总成一份报告。
对抗评审:           /interrogate 严格审查这个 PR，只保留运行实证能复现的真问题。
测试驱动:           /tdd 先写最小失败用例，再实现修复。
去 AI 味:          帮我用 /unslop 精简并润色一下刚改好的文档和文案。
复盘沉淀:           /reflect 刚才这轮耗时太久了，把教训沉淀到 skill 里避免下次重演。
根治重复错误:       /correct
瘦身提示词文档:     /no-prose
留决策日志:         /show-me-your-work 记录关键决策轨迹，我回来方便审阅。
定制个人模式:       /automate-me
求助选型:           /poteto-help 审查当前分支的改动该用哪个 skill？
```

</details>

## `poteto-agent` 与 `Comment Sicko` 子代理

- [`/poteto-mode`](./skills/poteto-mode/SKILL.md) 在接收指令的主对话中运行，由主对话掌管 Playbook、步骤清单以及所有子代理调度。
- [`poteto-agent`](./agents/poteto-agent.md) 是 `/poteto-mode` 派发执行子任务时使用的专用子代理模板，会在干活前完整读取 `poteto-mode` 及其原则索引，避免普通通用子代理偏离工程规范（请勿直接用 `poteto-agent` 来运行顶层 Playbook）。
- [`comment-sicko`](./agents/comment-sicko.md) 是专门用来猎杀废话注释与掩盖性注释的只读评审子代理，通常由 [`/no-comments`](./skills/no-comments/SKILL.md) 触发。

## 24 条工程原则

24 个短小精炼的原则 skill，每个聚焦一条核心工程准则。`/poteto-mode` 会在任务开始时读取内联索引并在回复中注明哪条原则影响了具体决策；你也可以在对话中直接点名引导（例如“按 `prove-it-works` 原则，把真实运行输出贴出来”）。

<details>
<summary>查看全部 24 条原则</summary>

| 原则 | 分组 | 核心准则 |
|---|---|---|
| [laziness-protocol](./skills/principle-laziness-protocol/SKILL.md) | core | 优先删减代码，用能解决问题的最小改动完成任务。 |
| [foundational-thinking](./skills/principle-foundational-thinking/SKILL.md) | core | 写逻辑前先想清核心类型、数据结构、脚手架与业务顺序以及并发共享状态；数据结构对了，下游代码自然清晰。 |
| [redesign-from-first-principles](./skills/principle-redesign-from-first-principles/SKILL.md) | core | 把新需求当作第一天就存在的基础假设来重新设计，而不是硬打补丁。 |
| [attack-the-premise](./skills/principle-attack-the-premise/SKILL.md) | core | 基于同一前提的修复连续失败两次以上时，把该前提写出来并直接验证，别再盲目修补。 |
| [subtract-before-you-add](./skills/principle-subtract-before-you-add/SKILL.md) | core | 先删掉死代码、冗余校验和占位引用，再在更干净的底座上加新逻辑。 |
| [minimize-reader-load](./skills/principle-minimize-reader-load/SKILL.md) | core | 减少“问题到答案”之间的跳转层级与读者脑中的隐式状态；折叠单调用方包装并缩小可变作用域。 |
| [outcome-oriented-execution](./skills/principle-outcome-oriented-execution/SKILL.md) | core | 在明确分阶段的重构与迁移中直奔目标架构，不为了平滑过渡堆砌一次性兼容代码。 |
| [experience-first](./skills/principle-experience-first/SKILL.md) | core | 优先保证用户体验而非实现省事；宁可交付少数打磨到位的功能，不做一堆半成品。 |
| [exhaust-the-design-space](./skills/principle-exhaust-the-design-space/SKILL.md) | core | 拍板前构建 2–3 个互相竞争的原型并排对比。 |
| [build-the-lever](./skills/principle-build-the-lever/SKILL.md) | core | 遇到非琐碎的修改、迁移、分析或校验时，先做工具（codemod、脚本、生成器或子代理 skill）而不是纯手工操作，让审阅者也能复跑验证。 |
| [model-the-domain](./skills/principle-model-the-domain/SKILL.md) | architecture | 用清晰的数据结构编码业务领域模型，而不是散落各处的条件分支。 |
| [boundary-discipline](./skills/principle-boundary-discipline/SKILL.md) | architecture | 把防御校验集中在系统边界（CLI、配置、网络、外部 API），内部信任类型并把业务逻辑保持为纯函数。 |
| [type-system-discipline](./skills/principle-type-system-discipline/SKILL.md) | architecture | 让非法状态在类型层面无法表示，使用语义化类型、边界解析、穷尽匹配，并从权威 schema 派生类型。 |
| [make-operations-idempotent](./skills/principle-make-operations-idempotent/SKILL.md) | architecture | 无论之前是否部分失败过，重复执行都能收敛到同一终态。 |
| [migrate-callers-then-delete-legacy-apis](./skills/principle-migrate-callers-then-delete-legacy-apis/SKILL.md) | architecture | 在同一波变更里迁移全部调用方并删除旧 API，不长期残留兼容层。 |
| [separate-before-serializing-shared-state](./skills/principle-separate-before-serializing-shared-state/SKILL.md) | architecture | 先尝试消除状态共享；只有真正存在单一共享写入者不变量时，才在结构上做串行化。 |
| [prove-it-works](./skills/principle-prove-it-works/SKILL.md) | verification | 宣告完成前，必须针对真实产物做验证（实际运行功能、读取真实结果、检查 diff），不以“能编译通过”或口头声明交差。 |
| [fix-root-causes](./skills/principle-fix-root-causes/SKILL.md) | verification | 从表象一路追查到系统最早出错的位置并在源头修复；防御性判断只有在其处理的状态确实合法时才算修复。 |
| [sequence-verifiable-units](./skills/principle-sequence-verifiable-units/SKILL.md) | verification | 将多步工作拆成各自可独立验证的小单元，逐个验证推进，并让提交/PR 顺序本身就能向审阅者自证正确性。 |
| [test-behavior-not-implementation](./skills/principle-test-behavior-not-implementation/SKILL.md) | verification | 测试应断言用户可观测的外部行为，行为破坏时失败、仅改内部实现时保持通过。 |
| [explain-the-number](./skills/principle-explain-the-number/SKILL.md) | verification | 信任、汇报或依据任何实测指标（提速、回退、吞吐、延迟、评测分）前，先找出决定该数字的真正瓶颈，排除测偏的可能。 |
| [guard-the-context-window](./skills/principle-guard-the-context-window/SKILL.md) | delegation | 把大块读取与批量操作交给子代理，主线程只保留提炼后的摘要。 |
| [never-block-on-the-human](./skills/principle-never-block-on-the-human/SKILL.md) | delegation | 可逆工作直接推进并呈现结果让人类事后纠偏；仅在不可逆操作前暂停确认。 |
| [encode-lessons-in-structure](./skills/principle-encode-lessons-in-structure/SKILL.md) | meta | 发现自己在重复写同一条约束时，把它固化为 Lint、元数据标记、运行时检查或脚本，而不是再堆更多文字。 |

</details>

## 未随本插件附带的内容

`poteto-mode` 中提及的少数 Cursor 生态组件未打包在本插件内：

- `/deslop`、`control-cli`、`control-ui` 来自 Cursor 的 `cursor-team-kit` 插件；
- `/create-skill`、`/autopilot` 为 Cursor 内置命令（在 `poteto-mode` 中，PR 状态跟进会路由到 [babysit playbook](./skills/poteto-mode/playbooks/babysit.md)）。

## 为什么没有单独的 Planning Skill？

Antigravity 与 Cursor 本身都已经内置了优秀的 Plan Mode，可以与 `pstack` 配合使用。作者本人也更相信“代码才是最好的规格说明”；若确实需要做跨阶段规划，直接让 [`/poteto-mode`](./skills/poteto-mode/SKILL.md) 出方案即可触发 [multi-phase-plan](./skills/poteto-mode/playbooks/multi-phase-plan.md)。

## 改造成你自己的工作流

- **个人模式**：运行 [`/automate-me`](./skills/automate-me/SKILL.md)，基于你最近的历史对话提炼出 `<your-name>-mode` skill，底层继续复用 `pstack` 的全部能力。
- **按角色配模型**：运行 [`/setup-pstack`](./skills/setup-pstack/SKILL.md)，检测当前可用模型并写入全局规则 `~/.gemini/config/rules/pstack-models.md`。日后上游调整默认配置时，重新运行一次 `/setup-pstack` 即可自动更新旧默认值并保留你手动覆盖的角色。

## 自动化（仅 Cursor）

上游 `pstack` 还附带了一个默认休眠的 [benny 自动化包](https://github.com/cursor/plugins/tree/main/pstack/automations/benny)（说明见 [`FOR_AGENTS.md`](https://github.com/cursor/plugins/blob/main/pstack/automations/benny/FOR_AGENTS.md)），用于分诊 Slack 问题并带 UI 实证自动修复 Bug。该能力依赖 Cursor Automations，仅支持 Cursor，因此未包含在本 Antigravity 独立仓库中。

## 开源协议

MIT
