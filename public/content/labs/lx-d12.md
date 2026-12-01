# MySQL 远程连接失败：先看日志与监听，再收紧账号权限

- 题目编号：`lx-d12`
- 所属模块：运维实操营 · Linux 服务器实操
- 题目类型：运维实操（终端实操）
- 难度 / 建议时长：进阶 / 25 分钟
- 文档路径：`public/content/labs/lx-d12.md`（站内地址 `/content/labs/lx-d12.md`）

> 本文供学员和站内 AI 生成演练步骤使用；AI 生成的脚本必须先预览、再由用户确认执行。

> ⚠️ 仅在可重建的隔离演练环境使用。不要对生产数据库、重要数据或真实公网服务执行本题的配置和权限变更。

## 1. 题目目标与业务背景

**目标**：按日志和命令输出依次区分网络监听、MySQL 账号 Host 匹配、客户端认证插件兼容性；使用私网监听和最小权限恢复演练连接。

**背景**：MES 报工服务 mes-report-api（10.20.4.32）连接 MySQL 8.0（10.20.4.15），业务库 `mesdb`，表 `report_records`。

**现象**：应用日志先报连接超时，再报 Connection refused；监听修复后，MySQL 返回 ERROR 1130。各阶段是模拟的逐层定位，不表示一个错误码同时代表所有故障。

## 2. 涉及的数据表或服务

- MySQL 8.0：私网地址 `10.20.4.15:3306`
- MES 应用主机：`10.20.4.32`；应用服务 `mes-report-api`
- `mesdb.report_records`：本题唯一授权范围
- MySQL 错误日志：本演练镜像使用 `/var/log/mysql/error.log`；真实机器先按其配置确认路径

## 3. 需要的账号与权限

- 需有权限读取应用/数据库日志、备份并修改演练配置，以及在隔离数据库创建专用用户和表级授权。
- 应用账号只匹配来源 `10.20.4.32`，只获业务表所需权限；不授予全局权限或 Host `%`。
- 密码只通过安全凭证管理器提供；管理员会话用 `MYSQL_HISTFILE=/dev/null` 关闭 MySQL 命令历史，禁止写入命令参数、脚本、日志、聊天或仓库。

## 4. 环境要求（演练专用）

### 4.1 规格基线

- Debian 12/Ubuntu 22.04 或同类 systemd Linux；MySQL 8.0；终端可运行 `ss`、`journalctl`、`grep`、`tail` 与 MySQL 客户端。
- 仅使用可随时重建的隔离虚拟机和虚构的私网地址；演练机上预置 `mes-report-api` 日志与 `mesdb.report_records`。

### 4.2 额外要求

- MySQL 当前只监听 `127.0.0.1:3306`，配置中 `bind-address = 127.0.0.1`。
- 现有 `mes_app` 账号仅为 `'mes_app'@'localhost'`；连接日志、MySQL 错误日志和应用健康检查均为预置模拟数据。
- 预置私网应用地址 `10.20.4.32` 和数据库地址 `10.20.4.15`；不需要真实公网访问。

### 4.3 破坏性提示

> ⚠️ 本题会备份并修改 MySQL 监听配置、重启演练数据库、创建账号和授予权限。仅限隔离演练机；执行前确认目标和回滚副本。任何失败先停止，不要通过开放公网或扩大权限绕过。

## 5. 标准步骤

1. 读取 `mes-report-api` 日志，判断超时、Connection refused 或认证拒绝发生在哪一层。
2. 用 `ss -lntp | grep 3306` 检查监听，再核对 `bind-address`。
3. 先备份 `mysqld.cnf`，再只改为私网地址 `10.20.4.15`；不要开放所有网卡。
4. 在隔离演练机重启 MySQL，并单独复核服务监听。
5. 从 `10.20.4.32` 测试；ERROR 1130 表示 Host 账号不匹配，不是网络监听问题。
6. 管理员查询 `mysql.user` 的 `user`、`host`、`plugin`，并看 `/var/log/mysql/error.log`。
7. 设置 `MYSQL_HISTFILE=/dev/null` 后交互登录管理员会话，避免建用户语句里的密码进入客户端历史。
8. 在该会话中为 `10.20.4.32` 创建专用账号，并用安全凭证管理器输入密码。
9. 只给 `mesdb.report_records` 授予 `SELECT, INSERT, UPDATE`，然后用 `SHOW GRANTS` 核对。
10. 从应用主机验证 `SELECT 1`。若客户端不支持 `caching_sha2_password`，升级兼容驱动后重测，不要全局降级认证。

## 6. 验收标准（可机器判定）

每步由终端命令正则判定；需结合输出解释错误所在层级。命中命令不等于已在真实环境完成变更。

| 步骤 | 目标 | 可接受命令正则 |
| --- | --- | --- |
| s1 | 先从 MES 应用日志确认故障阶段 | `^journalctl\b.*-u\s+mes-report-api` |
| s2 | 确认 MySQL 当前监听地址 | `^ss\b.*3306` |
| s3 | 确认 mysqld.cnf 的 bind-address | `^grep\b.*bind-address.*mysqld\.cnf` |
| s4 | 先备份 MySQL 配置 | `^sudo\s+cp\b.*mysqld\.cnf.*\.bak` |
| s5 | 把 bind-address 改为题目给出的私网地址 | `^sudo\s+sed\b.*bind-address.*10\.20\.4\.15` |
| s6 | 重启隔离演练机上的 MySQL | `^sudo\s+systemctl\s+restart\s+mysql` |
| s7 | 复核服务监听在指定私网地址 | `^ss\b.*10\.20\.4\.15.*3306` |
| s8 | 从应用主机重试并辨认 Host 授权错误 | `^mysql\b.*-h\s+10\.20\.4\.15.*-u\s+mes_app` |
| s9 | 检查 mes_app 的 Host 与认证插件 | `^mysql\b.*SELECT\s+user,\s*host,\s*plugin.*mysql\.user` |
| s10 | 用 MySQL 错误日志交叉核对拒绝原因 | `^tail\b.*mysql.*error\.log` |
| s11 | 关闭 MySQL 客户端历史后，打开管理员交互会话 | `^MYSQL_HISTFILE=/dev/null\s+mysql\s+-u\s+root\s+-p$` |
| s12 | 在管理员会话中为应用主机创建专用账号 | `^CREATE\s+USER\s+'mes_app'@'10\.20\.4\.32'\s+IDENTIFIED\s+WITH\s+caching_sha2_password\s+BY\s+'.+';?$` |
| s13 | 只授予业务表所需的最小权限 | `^GRANT\s+SELECT,\s*INSERT,\s*UPDATE\s+ON\s+mesdb\.report_records\s+TO\s+'mes_app'@'10\.20\.4\.32';?$` |
| s14 | 核对该账号最终授权 | `^SHOW\s+GRANTS\s+FOR\s+'mes_app'@'10\.20\.4\.32';?$` |
| s15 | 从应用主机验证 SQL 连接 | `^mysql\b.*-h\s+10\.20\.4\.15.*-u\s+mes_app.*SELECT\s+1` |

## 7. 常见错误与排查提示

- 连接超时或拒绝：先检查路由、监听和防火墙；这些错误发生在账号认证前。
- `ERROR 1130`：请求已到 MySQL，但没有适用于该来源的 `user@host` 记录；`'mes_app'@'localhost'` 不适用于远程应用。
- MySQL 错误日志路径取决于部署配置；本题镜像固定为 `/var/log/mysql/error.log`，真实环境不要盲猜。
- 若驱动明确报告不支持 `caching_sha2_password`，核对驱动版本并升级兼容客户端；不要为绕过问题放宽 Host 或全局更改认证插件。
- `CREATE USER`/`GRANT` 会立即更新授权表，不需要额外 `FLUSH PRIVILEGES`。
- 演练会拦截 `GRANT ALL`、`ON *.*` 和 Host `%`；无论在 MySQL 提示符直接输入 SQL，还是用 `mysql -e`，都不能绕过。也禁止 `bind-address=0.0.0.0` 或对所有来源开放 3306。

## 8. AI 环境准备步骤（供站内 AI 生成准备脚本）

只在用户确认的隔离演练主机运行；先预览脚本并确认目标主机和备份路径。

- 记录 `ss`、配置文件副本、MySQL 服务状态、应用和数据库日志基线。
- 预置一个只含模拟数据的 `mesdb.report_records`，限制应用测试地址为 `10.20.4.32`。
- 预置 localhost-only 账号和模拟连接错误；不复制或读取真实口令、密钥、业务数据。
- 设定可恢复快照与演练结束后的清理方式；不自动触碰其他机器。

## 9. AI 执行脚本要点（供站内 AI 生成执行脚本）

- 先备份原始 `mysqld.cnf`，只把 bind-address 改为指定私网地址；验证配置再重启服务。
- 先在 MySQL 错误日志确认 ERROR 1130，再针对精确应用来源建账号并只授权目标表。
- 演练密码通过受控凭证输入，不打印到输出，不写文件或命令历史。
- 每步检查返回码、服务监听、账号 Host 和 `SHOW GRANTS`；失败即停止并按备份回滚。
- 客户端插件不兼容时先检查并升级应用驱动，再从应用主机验证，不擅自降级数据库认证。

## 10. 安全边界与失败处理

本题不授权连接真实生产机或真实业务库，不授权把 MySQL 暴露到公网。目标、私网地址或回滚点无法核实，或出现未预期数据/错误时，立即停止并保留日志；不要猜目录、放宽权限或重试破坏性步骤。
