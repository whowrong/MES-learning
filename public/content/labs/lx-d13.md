# TiDB Cloud 免费实例连通：按控制台参数接通，避开 TLS 与账号前缀坑

- 题目编号：`lx-d13`
- 所属模块：运维实操营 · Linux 服务器实操
- 题目类型：运维实操（终端实操）
- 难度 / 建议时长：入门 / 20 分钟
- 文档路径：`public/content/labs/lx-d13.md`（站内地址 `/content/labs/lx-d13.md`）

> 本文供学员和站内 AI 生成演练步骤使用；AI 生成的脚本必须先预览、再由用户确认执行。

> ⚠️ 仅在可重建的隔离演练环境使用。不要对生产数据库、重要数据或真实公网服务执行本题的配置和权限变更。

## 1. 题目目标与业务背景

**目标**：按控制台给的参数接通 TiDB Cloud 免费 Starter 实例：端口 4000、强制 TLS、用户名带实例前缀；在 test 库完成建表写入查回，并认出免费额度用完的报错。

**背景**：MES 演练环境的报工服务要连一台刚开好的 TiDB Cloud 免费 Starter 实例（MySQL 协议兼容），在 test 库里做一张演练表验证读写。连接参数只在控制台 Connect 对话框和演练参数文件里。

**现象**：第一次按 MySQL 老习惯连，报 TLS 错误；补上 TLS 又报 Access denied，用户名写的是裸 root。

> 本题全部命令输出均为演练模拟；主机名与实例前缀是占位值，真实参数以自己实例的控制台 Connect 对话框为准。

## 2. 涉及的数据表或服务

- TiDB Cloud 免费 Starter 实例：主机 `gateway01.ap-northeast-1.prod.aws.tidbcloud.com:4000`，用户名 `a1B2c3D4e5F6g7H8.root`，库 `test`，演练表 `test.mes_ping`
- 第二台额度已用完的演练实例：主机 `gateway02.ap-northeast-1.prod.aws.tidbcloud.com:4000`，用户名 `b2C3d4E5f6G7h8I9.root`（只用于复现配额报错）
- 演练机 `mes-db-01`：装有 mysql 客户端与 nc，用 `~/tidb-connect.txt` 存放演练连接参数
- 本站 SQL 工作台也可以登记 TiDB 连接：类型选 TiDB，端口默认 4000，本站自动开 TLS

## 3. 需要的账号与权限

- 在 TiDB Cloud 控制台 Connect 对话框里生成口令（只显示一次，立即复制保存）；口令只交互输入，不写入命令、文档、脚本或 shell 历史。
- 演练账号只需 test 库的建表与读写权限；不要用生产账号，不要动业务库。
- 需要在演练机上读演练参数文件、运行 mysql 客户端与 nc，以及在 test 库建表删表。

## 4. 环境要求（演练专用）

### 4.1 规格基线

- Debian 12/Ubuntu 22.04 或同类 systemd Linux；装有 mysql 客户端与 nc；终端可运行 `cat`、`nc`、`mysql`。
- 演练机上预置 `~/tidb-connect.txt`（主机、端口、用户名、库名四项）；不需要真实 TiDB Cloud 账号，本题全部输出为模拟。
- 仅使用可随时重建的隔离虚拟机和虚构的演练参数；不要对真实公网服务执行本题命令。

### 4.2 额外要求

- TiDB Cloud 的 MySQL 协议端口是 4000，不是自建 MySQL 默认的 3306；公共端点强制 TLS，必须带 `--ssl-mode=VERIFY_IDENTITY`。
- 用户名必须带实例前缀，格式是 `<前缀>.root`；裸 root 在云端不存在。
- 免费 Starter 档：每实例每月 5 GiB 行存、5 GiB 列存、5000 万 RU，每组织前 5 个实例免费，不用信用卡；新实例默认放行全部 IP，连不上先看防火墙规则。
- 默认库是 test；查到的版本号形如 `8.0.11-TiDB-v8.5.x`，其中 8.0.11 是 MySQL 协议兼容号，补丁号随实例版本而变。
- 本站直连 TiDB Cloud 时用系统默认 CA 校验（TiDB Cloud 用公开 CA，无需自备证书文件）。

### 4.3 破坏性提示

> ⚠️ 本题只在 test 库建一张演练表并在结束时删掉。仅限隔离演练机；执行前确认目标库是 test，不要在生产库或业务库建表。任何失败先停止，不要通过放宽权限或关闭 TLS 绕过。

## 5. 标准步骤

1. 用 `cat ~/tidb-connect.txt` 核对主机、端口、用户名、库名四项。
2. 用 `nc -vz gateway01.ap-northeast-1.prod.aws.tidbcloud.com 4000` 测端口通不通。
3. 按 MySQL 老习惯不带 TLS 连一次：`mysql -h gateway01.ap-northeast-1.prod.aws.tidbcloud.com -P 4000 -u a1B2c3D4e5F6g7H8.root -p`，记下 TLS 报错原文。
4. 补上 TLS 再连，用户名先写裸 root：`mysql --ssl-mode=VERIFY_IDENTITY --ssl-ca=/etc/ssl/cert.pem -h gateway01.ap-northeast-1.prod.aws.tidbcloud.com -P 4000 -u root -p`，看 1045 报错。
5. 用户名改成带前缀的 `a1B2c3D4e5F6g7H8.root`，加 TLS 正式连通，再 `SELECT VERSION()` 验证。
6. 在 test 库建演练表：`CREATE TABLE test.mes_ping (id INT PRIMARY KEY, note VARCHAR(50));`。
7. 往演练表写一行：`INSERT INTO test.mes_ping VALUES (1, "mes-board ping");`。
8. 把刚写的一行查回来：`SELECT * FROM test.mes_ping;`。
9. 换一台额度已用完的演练实例复现配额报错：`mysql --ssl-mode=VERIFY_IDENTITY -h gateway02.ap-northeast-1.prod.aws.tidbcloud.com -P 4000 -u b2C3d4E5f6G7h8I9.root -p -e "SELECT 1"`。
10. 删掉演练表收尾：`DROP TABLE test.mes_ping;`，再 `exit` 退出会话。

## 6. 验收标准（可机器判定）

每步由终端命令正则判定；需结合输出解释错误所在层级。命中命令不等于已在真实环境完成变更。

| 步骤 | 目标 | 可接受命令正则 |
| --- | --- | --- |
| s1 | 核对演练参数文件里的连接参数 | `^cat\b.*tidb-connect` |
| s2 | 测 4000 端口通不通 | `^nc\b.*4000` |
| s3 | 按老习惯不带 TLS 连一次，看报错 | `^mysql\b.*-h\s+gateway01\.ap-northeast-1\.prod\.aws\.tidbcloud\.com.*-P\s+4000` |
| s4 | 补上 TLS，但用户名先写裸 root，看报错 | `^mysql\b.*--ssl-mode=VERIFY_IDENTITY.*-u\s+root` |
| s5 | 用带前缀的用户名加 TLS 正式连通，并查版本 | `^mysql\b.*--ssl-mode=VERIFY_IDENTITY.*-u\s+'?[A-Za-z0-9]+\.root'?` |
| s6 | 在 test 库建一张演练表 | `^CREATE\s+TABLE\b.*mes_ping` |
| s7 | 往演练表写一行 | `^INSERT\b.*INTO\s+mes_ping` |
| s8 | 把刚写的一行查回来 | `^SELECT\b.*FROM\s+mes_ping` |
| s9 | 换一台额度已用完的演练实例，认出配额报错 | `^mysql\b.*--ssl-mode=VERIFY_IDENTITY.*-e\s+"SELECT 1"` |
| s10 | 删掉演练表，收尾 | `^DROP\s+TABLE\b.*mes_ping` |

## 7. 常见错误与排查提示

- TLS 报错（ERROR 2026）：客户端没带 TLS 参数；TiDB Cloud 公共端点强制 TLS，补上 `--ssl-mode=VERIFY_IDENTITY` 再连。
- ERROR 1045 且用户名是裸 root：TiDB Cloud 的用户名必须带实例前缀，改成 `<前缀>.root` 再连。
- ERROR 1045 且客户端已传口令：口令可能输错或过期，先重输一次；反复失败就从控制台重新生成，不要把口令写进命令或文档。
- 端口写成 3306：TiDB Cloud 的 MySQL 协议端口是 4000，3306 是自建 MySQL 的默认端口。
- 主机名拼错或解析失败：主机、端口、用户名都从控制台 Connect 对话框复制，不要手打。
- 额度用完的报错：免费额度用完会直接拒绝新连接，不是网络问题；等下月重置或提高 spending limit，不要反复重试。
- 连接超时：先用 nc 测 4000 端口；端口不通是网络与防火墙层面的事，再看实例的防火墙规则。
- 版本串里的 8.0.11 是 MySQL 协议兼容号，不代表装了 MySQL 8.0.11；后面 TiDB-v8.5.x 才是 TiDB 自身版本。

## 8. AI 环境准备步骤（供站内 AI 生成准备脚本）

只在用户确认的隔离演练主机运行；先预览脚本并确认目标主机和备份路径。

- 记录演练参数文件、mysql 客户端版本、nc 测端口的基线。
- 预置一个只含模拟数据的 `test.mes_ping` 演练目标，限制操作范围在 test 库。
- 预置不带 TLS 与裸 root 的模拟报错；不复制或读取真实口令、密钥、业务数据。
- 设定可恢复快照与演练结束后的清理方式；不自动触碰其他机器。

## 9. AI 执行脚本要点（供站内 AI 生成执行脚本）

- 先核对控制台参数，再测端口，最后才连库；每步先看报错原文再定下一步。
- 先复现 TLS 报错与 1045 报错，再按正确参数连通；不要跳过报错直接给最终命令。
- 演练口令通过受控凭证输入，不打印到输出，不写文件或命令历史。
- 每步检查返回码与输出；失败即停止并按备份回滚。
- 额度报错出现时先停手核对用量，不要反复重试撞墙。

## 10. 安全边界与失败处理

本题不授权连接真实生产机或真实业务库，不授权把口令写入命令、文档或脚本。目标、主机地址或回滚点无法核实，或出现未预期数据或错误时，立即停止并保留日志；不要猜目录、放宽权限、关闭 TLS 或重试破坏性步骤。
