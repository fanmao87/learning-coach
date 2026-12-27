# 辅助脚本（收口、Archify PNG 导出）

三个脚本都是纯 Node 内置模块、无 npm 依赖。DSH 环境里如果 PATH 没有 `node`，在 PowerShell 可用：

```powershell
$env:ELECTRON_RUN_AS_NODE = '1'
& $env:DSH_NODE_EXECUTABLE <script.js> <args...>
```

## extract_main_dialogue.js

从当前离线会话日志 `session.v4.jsonl.zstd` 抽用户消息和最终文本。

```powershell
$env:ELECTRON_RUN_AS_NODE = '1'
& $env:DSH_NODE_EXECUTABLE "$env:USERPROFILE\.dsh\skills\learning-coach\scripts\extract_main_dialogue.js" "<session.v4.jsonl.zstd path>" "<out.json>"
```

输出 `{ userMessages: [{time,text,seq}], finals: [{turn,step,time,text}] }`。会话日志路径可从 `%USERPROFILE%\.dsh\sessions\<工作区>\session-<id>\session.v4.jsonl.zstd` 找，`DSH_SESSION_ID` 可定位当前会话。只把 `source.kind == "user"` 的文本算用户问题；系统 reminder 不是问题。

## ldb_followup_read.js

读取 Chromium LevelDB 的 `.ldb` SSTable，查找含指定 needle 的键并解出 JSON。主会话的浮窗/侧边栏追问存在：

```
%APPDATA%\@deepseek-ai\dsh-desktop\Local Storage\leveldb\*.ldb
```

键包含 `followup.v1.<DSH_SESSION_ID>`（有时底层键字符串只残留 `followup...`，可先用 `followup.` 或会话 ID 作 needle）。

```powershell
$env:ELECTRON_RUN_AS_NODE = '1'
& $env:DSH_NODE_EXECUTABLE "$env:USERPROFILE\.dsh\skills\learning-coach\scripts\ldb_followup_read.js" "<000xxx.ldb>" "<needle>" "<out.json>"
```

- 它会在 stdout 打印 JSON；给第 4 个参数时也写入文件。
- 逐个扫 `*.ldb`；**不要只读一个分片**。不同分片可能包含同一 key 的旧值/新值，取 `updatedAt` 最新并合并新消息。
- 若报 `unknown block compression` / 找不到，可能值在未压缩的 `*.log`。可把 `*.log` 当二进制用 UTF-16LE/UTF8 搜 needle 后人工抽文本；仍读不到就如实在汇报里说“浮窗层未抽到”，不能编造。
- 本脚本只读文件，不改 DSH 数据。

## export_png.mjs

把 Archify 已交付的静态 HTML 整页导出成一张 PNG（Windows、本机 Chrome/Edge、无 npm 依赖；需要 Node 22+ 的全局 `fetch`/`WebSocket`）。**HTML/JSON 源在工作区，导出的 PNG 才放笔记库的课程 `学习图\`**。

```powershell
node "$env:USERPROFILE\.dsh\skills\learning-coach\scripts\export_png.mjs" "<工作区>\Archify\矩阵1\矩阵1-知识地图.html" "<工作区>\导出PNG\矩阵1-知识地图.png" 1600 1.5 light
```

- 参数：`input.html output.png [CSS宽度=1600] [像素倍率=1.5] [theme=light|dark]`。
- 以 light 主题、隐藏悬浮工具条、`captureBeyondViewport` 导出整页。浏览器默认找 `CHROME_PATH` 或 Chrome/Edge 的默认 Windows 安装路径；找不到就设 `CHROME_PATH`。
- 导出的原始 PNG 有整页留白：复制到 vault `学习图\` 前裁边（只裁空白，不裁标题/图例/节点文字），再给用户看导出图。未安装浏览器或导出失败就如实说，不拿截图冒充。
