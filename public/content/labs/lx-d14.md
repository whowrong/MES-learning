# 调虚拟工厂 REST API：curl 登录取凭证、查设备、拉遥测、查批次

- 题目编号：`lx-d14`
- 所属模块：运维实操营 · Linux 服务器实操
- 题目类型：运维实操（终端实操）
- 难度 / 建议时长：入门 / 20 分钟
- 文档路径：`public/content/labs/lx-d14.md`（站内地址 `/content/labs/lx-d14.md`）

> 本文供学员和站内 AI 生成演练步骤使用；AI 生成的脚本必须先预览、再由用户确认执行。

> ⚠️ 仅在可重建的隔离演练环境使用。不要对生产数据库、重要数据或真实公网服务执行本题的配置和权限变更。

## 1. 题目目标与业务背景

**目标**：用 curl 走通一次只读联调：登录拿凭证、查三条线 10 台设备、拉 history 遥测、查批次与故障，最后对一下数据的日期，并确认凭证没有写进任何文件。

**背景**：虚拟工厂的接口是现成的，但联调之前要先确认三件事：接口地址对不对、凭证怎么拿、数据新不新鲜。MES 二次开发的第一步就是把设备数据接进来，这次演练只读不写。

**现象**：不带凭证调接口回 401；遥测没有单独的端点，要走 history 接口；最新遥测停在 11 月 11 日，最新批次还是 D20261110——接口通着，但数据是旧的。

> 本题全部命令输出均为演练模拟；设备清单、遥测值、批次号取自 2026-12-09 实测导出，真实数据以自己账号登录虚拟工厂后看到的为准。

## 2. 涉及的数据表或服务

- 虚拟工厂：`https://vismqvgd-express-virtual-factory-sim.apps-1.websson.cloud/`，接口全部带 `/v1` 前缀
- OpenAPI 文档：`/api/v1/openapi.json`（25 个路径，以这个文档为准）
- 登录接口：`POST /api/v1/auth/login`，返回一串临时凭证
- 设备列表：`GET /api/v1/devices`，三条线 10 台设备（A3 五台、B1 四台、C1 一台）
- 遥测：`GET /api/v1/devices/{code}/history`，没有单独的 `/telemetry` 端点
- 批次：`GET /api/v1/batches`，5 条，最新 D20261110（2026-11-10）
- 故障：`GET /api/v1/faults`，22 条规则定义，全部未激活
- 演练机 `mes-api-01`：装有 curl 与 grep，用 `$VF_BASE` 存放虚拟工厂地址

## 3. 需要的账号与权限

- 用自己的虚拟工厂账号登录（用户名以自己账号为准，示例用 monika）；口令只交互输入，不写入命令、文档、脚本或 shell 历史。
- 本题只读不写：不调任何写接口，不改虚拟工厂的任何数据，不动 MES 适配中心与 Webhook 开关。
- 凭证只放变量里（`$TOKEN`），不写进文件、命令历史或聊天记录；过期了重新登录再拿。

## 4. 环境要求（演练专用）

### 4.1 规格基线

- Debian 12/Ubuntu 22.04 或同类 systemd Linux；装有 curl 与 grep；终端可运行 `export`、`curl`、`grep`。
- 演练机上预置 `$VF_BASE` 变量（虚拟工厂地址）；不需要真实账号也能看模拟输出，但要真跑通需要自己的账号。
- 仅使用可随时重建的隔离虚拟机和自己的演练账号；不要对真实公网服务执行本题之外的命令。

### 4.2 额外要求

- 接口全部带 `/v1` 前缀：`/api/v1/devices`、`/api/v1/batches`、`/api/v1/devices/{code}/history`、`/api/v1/faults`；不带前缀的地址回 NOT_FOUND。
- 没有 `/telemetry` 端点，遥测走 history 接口；查之前先看 OpenAPI 文档，确认端点到底有没有。
- 遥测记录结构是 `{id, ts, payload:{di[4], do[4], registers:{D100,D101,D102}, run_state, fault_code}}`；寄存器名叫 D100/D101/D102，不要按旧的 1000+ 基地址去猜。
- 数据新鲜度：最新遥测 2026-11-11，最新批次 D20261110，11 月 11 日之后无新数据；先确认数据生成是不是停了，再往下做看板。
- 故障列表 22 条都是规则定义、全部未激活；首页 0 台故障设备。做报警联调要先分清「规则」和「正在发生的故障」。
- WebSocket（wss /ws）与 MQTT（wss /mqtt，主题 factory/devices/#）是 2026-12-04 的记录，未在 2026-12-09 导出里复核；本题只练 REST，订阅类接口以站内接口文档为准。

### 4.3 破坏性提示

> ⚠️ 本题只读不写：不调写接口，不改任何数据，不动适配中心与 Webhook 开关。口令与凭证不写进命令、文档、脚本或 shell 历史。任何失败先停止，不要通过放宽权限或关闭校验绕过。

## 5. 标准步骤

1. 设置地址变量：`export VF_BASE=https://vismqvgd-express-virtual-factory-sim.apps-1.websson.cloud`。
2. 看 OpenAPI 文档：`curl -s "$VF_BASE/api/v1/openapi.json" | head -c 400`，确认 25 个路径都在。
3. 登录拿凭证：先 `read -s VF_PASS` 交互输入口令，再 `curl -s -X POST "$VF_BASE/api/v1/auth/login" -H "Content-Type: application/json" -d '{"username": "monika", "password": "$VF_PASS"}'`，返回 `{"token": "eyJhbGciOi...（已脱敏，演练模拟）", "expires_in": 3600}`；把返回的凭证放进 `$TOKEN` 变量。
4. 不带凭证查设备列表：`curl -s "$VF_BASE/api/v1/devices"`，看 401 报错原文 `{"error": "unauthorized"}`。
5. 带凭证查设备列表：`curl -s -H "Authorization: Bearer $TOKEN" "$VF_BASE/api/v1/devices"`，确认三条线 10 台设备都在（9 台 RUNNING，A3-AGV-01 是 IDLE）。
6. 拉 A3-PLC-01 的 history 遥测：`curl -s -H "Authorization: Bearer $TOKEN" "$VF_BASE/api/v1/devices/A3-PLC-01/history?limit=5"`，最新一条 `id 1052，ts 2026-11-11T05:50:27.813Z，D100=1235、D101=3、D102=57，run_state RUN，fault_code 0`。
7. 查批次列表：`curl -s -H "Authorization: Bearer $TOKEN" "$VF_BASE/api/v1/batches"`，5 条批次，最新 D20261110（2026-11-10）。
8. 查故障规则列表：`curl -s -H "Authorization: Bearer $TOKEN" "$VF_BASE/api/v1/faults"`，22 条规则，全部未激活。
9. 取最新一条遥测的时间戳：`curl -s -H "Authorization: Bearer $TOKEN" "$VF_BASE/api/v1/devices/A3-PLC-01/history?limit=1" | grep -o '"ts": "[^"]*"'`，看到 `"ts": "2026-11-11T05:50:27.813Z"`，对一下数据新不新鲜。
10. 收尾：`grep -r "Authorization" ~/vf-* 2>/dev/null || echo "凭证没有落盘"`，确认凭证没有写进任何文件。

## 6. 验收标准（可机器判定）

每步由终端命令正则判定；需结合输出解释错误所在层级。命中命令不等于已在真实环境完成变更。

| 步骤 | 目标 | 可接受命令正则 |
| --- | --- | --- |
| s1 | 设置虚拟工厂地址变量 VF_BASE | `^export\s+VF_BASE=` |
| s2 | 看 OpenAPI 文档，确认 25 个接口路径都在 | `^curl\b.*openapi\.json` |
| s3 | 登录拿临时凭证 | `^curl\b.*auth/login` |
| s4 | 不带凭证查设备列表，看 401 | `^curl\b.*/api/v1/devices` |
| s5 | 带凭证查设备列表，确认三条线 10 台设备 | `^curl\b.*-H.*Authorization.*/api/v1/devices` |
| s6 | 拉 A3-PLC-01 的 history 遥测 | `^curl\b.*history` |
| s7 | 查批次列表，确认最新批次 | `^curl\b.*/api/v1/batches` |
| s8 | 查故障规则列表，确认都是未激活的规则定义 | `^curl\b.*/api/v1/faults` |
| s9 | 取最新一条遥测的时间戳，对一下数据新不新鲜 | `^curl\b.*history.*grep` |
| s10 | 收尾：确认凭证没有写进任何文件 | `^grep\b.*Authorization` |

## 7. 常见错误与排查提示

- 401：凭证过期或没放进请求头；先重新登录拿一串新的，再检查请求头里有没有带上它，不要先去车间看设备。
- 404：地址写错了，最常见的是漏了 `/v1` 前缀，或者去调不存在的 `/telemetry`；先看 OpenAPI 文档对一遍地址。
- 查到的设备不是 10 台：先确认地址变量 `$VF_BASE` 有没有设置对，再看返回的 JSON 是不是最新数据。
- 遥测的日期是 11 月 11 日：不是接口坏了，是数据生成停了；先在看板上标清日期，再确认数据生成。
- 凭证写进命令被拦截：凭证值不要写进命令（会进 shell 历史）；命令里只写 `$TOKEN` 变量，凭证值只放变量里。
- 口令写进命令被拦截：口令不要写进命令参数；先用 `read -s` 读进口令变量，命令里只写 `$VF_PASS`。
- 故障列表全是未激活：22 条都是规则定义，不是正在发生的故障；做报警联调先分清规则和正在发生的故障。

## 8. AI 环境准备步骤（供站内 AI 生成准备脚本）

只在用户确认的隔离演练主机运行；先预览脚本并确认目标主机和备份路径。

- 记录虚拟工厂地址、OpenAPI 文档路径与 25 个接口清单；预置只含模拟数据的演练输出。
- 预置不带凭证的 401 模拟报错与带凭证的正常返回；不复制或读取真实口令、凭证、业务数据。
- 设定可恢复快照与演练结束后的清理方式；不自动触碰其他机器。

## 9. AI 执行脚本要点（供站内 AI 生成执行脚本）

- 先看 OpenAPI 文档，再登录，最后才查数据；每步先看返回原文再定下一步。
- 先复现 401 报错，再带凭证调通；不要跳过报错直接给最终命令。
- 演练口令与凭证通过受控凭证输入，不打印到输出，不写文件或命令历史。
- 每步检查返回码与输出；失败即停止并按备份回滚。
- 数据日期对不上时先停手核对，不要把旧数当今天的数继续往下做。

## 10. 安全边界与失败处理

本题不授权连接真实生产机或真实业务库，不授权把口令或凭证写入命令、文档或脚本，不授权调写接口改动虚拟工厂数据。目标、主机地址或回滚点无法核实，或出现未预期数据或错误时，立即停止并保留日志；不要猜目录、放宽权限、关闭校验或重试破坏性步骤。
