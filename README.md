# learning-coach · 学习教练

一个给 DeepSeek Harness（DSH）用的课程学习技能：把「课程图 → 讲授 → 自测 → 批改 → 收口 → 复盘」做成可复查、可归档的闭环。以 Obsidian 为笔记库，支持任意课程；内置矩阵1 的落地约定作为范例。

## 它做什么

- **建课与课程图**：先确认资料、考试范围、目标和笔记落点；用 Archify 产出「总知识地图 + 至少一张重点/易混图」。
- **讲授**：读全本节 PPT 和教材对应页，按「是什么 → 为什么 → 条件 → 例子 → 联系 → 易错」写成一份可点击的 Markdown 讲义；关键推导展开中间步骤，不写「显然/易得/整理得」。
- **图文分工**：正文与 LaTeX 自己讲清的内容不再贴 PPT/教材截图；只有几何图、示意图、有标注的图/表或难重排的原排版才放裁好的原图，并标来源与看图重点。
- **考情与题源驱动**：备每节前读课程配置指定的作业题库与近年真题底稿，按最新考试信息分配计算/填空/证明的讲法；有指定题源就只选 4–5 道高质量原题（按配置，不足才从允许的真题补），不自行造题顶替。未指定才用默认「基础 2–3 + 标准 2–3」。
- **批改**：逐题 `✅ / ⚠️ / ❌`，**先指出作答问题，再给完整标准答案；答对的题也给**，并给错因分类和二刷提醒；不编分数，不羞辱。
- **收口**：用户说「学完了」或「开始下一节」时，先备份，再收全部追问（主对话 + 浮窗/侧边栏分支）、错题与易错，更新对话记录、错题卡、章节笔记、进度和变更日志，然后才开下一节。

## 工作区与笔记库的分工（2026-12-28 起）

| 位置 | 放什么 |
|---|---|
| 笔记库（vault）的课程目录 | 正式笔记、学习讲义 Markdown、必须看图才懂的原图、**最终导出的课程图 PNG** |
| `D:\Obsidian 工作区\学习教练\Archify\<课程>\` | Archify 的 HTML 与 JSON 源（可重渲染）、候选与中间稿 |
| `D:\Obsidian 工作区\学习教练\导出PNG\<课程>\` | 导出的整页原始 PNG（工作稿） |
| `D:\Obsidian 工作区\学习教练\自测卷\<课程>\` | 每节的 `-自测卷.md` 与批改后的 `-已批改.md` |
| `D:\Obsidian 工作区\学习教练\_tools\` | 可复用导出工具（如 `export_png.mjs`） |
| `C:\Users\fm\.dsh\skills\learning-coach\` | 本技能的 canonical 运行版 |
| 笔记库 `04--输出\学习教练（Learning Coach）\` | 本技能 Markdown 的展示副本（成果输出） |

- Archify 渲染正文在 vault 外进行；**vault 的 `学习图\` 只留 PNG**，不再放 HTML/JSON。
- 每节讲完把完整自测原题存到工作区；批改后另存一份已批改卷，保留 **原题 / 用户作答 / 批改与标准步骤 / 订正与错因**；这类过程档案不写进 vault 的笔记区。
- 错题卡、对话记录等正式沉淀仍只在收口时写入 vault，并先备份。

## 安装到 DSH

把本仓库的文件放到 DSH 用户级技能目录（Windows 默认）：

```text
C:\Users\<you>\.dsh\skills\learning-coach\
```

让 `SKILL.md` 位于该目录的根部、`references/` 与 `scripts/` 保持相对位置。重开会话或刷新技能列表后，在输入框输入 `/` 选择 `learning-coach`，再写「学 矩阵1 2.4」或「这是 2.4 的自测答案」。

## 目录

```text
learning-coach/
├── SKILL.md                    # 总入口：六种模式、硬规则、工作区与发布约定
├── README.md                   # 本文件
├── references/
│   ├── teaching.md             # 讲课、图文分工、讲义与自测卷
│   ├── grading.md              # 批改、错因、已批改卷
│   └── archiving.md            # 收口备份、追问提取、错题/对话/章节回填
└── scripts/
    ├── README.md               # 三个辅助脚本的用法
    ├── extract_main_dialogue.js # 抽主会话的 userMessages / finals
    ├── ldb_followup_read.js    # 只读解析浮窗的 Local Storage LevelDB
    └── export_png.mjs          # Archify HTML → 整页 PNG（Chrome/Edge + CDP）
```

## 辅助脚本

- `extract_main_dialogue.js`：从 DSH 的 `session.v4.jsonl.zstd` 抽用户消息和最终回答。
- `ldb_followup_read.js`：从桌面端 Local Storage 的 `.ldb` 中读取含 `followup.v1.<会话ID>` 的追问，逐个分片并按 `updatedAt` 合并。
- `export_png.mjs`：用 Chrome/Edge 无头模式把 Archify 的静态 HTML 导出为整页 PNG（需要 Node 22+，无 npm 依赖；浏览器路径可用 `CHROME_PATH` 指定）。

详细参数见 [scripts/README.md](scripts/README.md)。

## 约定

- 技能不编造教材页码、定理条件或用户成绩；读不清、提取不到就直说。
- 不把个人隐私、密码、token、会话路径写进技能仓库或笔记库。
- 笔记库的正式内容修改沿用用户的 `AGENTS.md`：先备份、追加不覆盖、目录节制。
- 本仓库只含技能文档与通用脚本，不含任何私人笔记数据。

版本记录：2026-12-28 首次公开发布；新增 Archify 工作区隔离、导出 PNG 脚本、每节自测卷与已批改卷工作流。2026-12-31 起：考情/题库驱动的备课与按配置题源小测；批改先点问题、再给每题完整标准答案；题库与逐题标准解归工作区。
