# 工单查得慢：让筛选和排序共用索引

## 1. 题目目标与业务背景

工单清单按 `status` 筛选、按 `plan_start` 排序。先看练习库中的查询计划，再建立复合索引并比较前后变化。题目标题：工单查得慢：让筛选和排序共用索引。

## 2. 涉及的数据表或服务

内置 SQLite 练习库的 `work_orders(status, plan_start, wo_no)`。

## 3. 需要的账号与权限

不需要额外账号或外部数据库权限；只使用站内内置练习库。

## 4. 环境要求（演练专用）

本题仅在演练专用的内置 SQLite 练习库执行，不要把题目 SQL 复制到客户或生产数据库。

### 4.1 规格基线

使用站内数据库实操营当前内置练习库。练习数据固定，便于复现查询计划。

### 4.2 额外要求

执行 `EXPLAIN QUERY PLAN` 时比较 `detail` 列；建索引后计划应通过 `idx_wo_status_start` 查找。这里验证的是计划变化，不是小样本上的耗时。

### 4.3 破坏性提示

`CREATE INDEX` 不修改业务行，但会改变内置库结构并占用空间。`IF NOT EXISTS` 允许安全重跑。需要重做建前对照时，只能在工作台重置内置练习库；重置会丢弃你在该内置库中的改动，不要对真实数据库做重置。

## 5. 标准步骤

1. 运行题面给出的 `EXPLAIN QUERY PLAN`，记录 `SCAN work_orders` 和临时排序提示。
2. 在演练专用 SQLite 库执行：`CREATE INDEX IF NOT EXISTS idx_wo_status_start ON work_orders(status, plan_start)`。
3. 再运行原来的 `EXPLAIN QUERY PLAN`，确认计划改为使用索引，且排序不再需要临时 B-tree。
4. 提交站内校验，确认索引确实存在。

## 6. 验收标准（可机器判定）

可机器判定条件：`work_orders` 上存在一个非唯一索引，列顺序恰为 `(status, plan_start)`（索引名自取，站内校验按表与列顺序核实，不认死某个名字）。站内校验 SQL（返回 `n = 1`）：`SELECT CASE WHEN COUNT(*) >= 1 THEN 1 ELSE 0 END AS n FROM pragma_index_list('work_orders') il WHERE il."unique" = 0 AND (SELECT group_concat(name, ',') FROM (SELECT name FROM pragma_index_info(il.name) ORDER BY seqno)) = 'status,plan_start'`。同时人工比较建索引前后的 EXPLAIN 输出；题库判分只核实索引存在，不把估算耗时当作验收结果。

## 7. 常见错误与排查提示

- SQLite 练习库中应使用 `EXPLAIN QUERY PLAN`；MySQL 等数据库的 EXPLAIN 语法和输出不同。
- 计划没有使用索引时，核对索引名、列顺序和 SQL 条件是否一致。
- 真实生产库是否值得加索引，要查看代表性数据、常用查询、写入频率和现有索引，不能只照搬练习结论。

## 8. AI 环境准备步骤（供站内 AI 生成准备脚本）

只识别站内的内置 SQLite 练习库；不创建远程连接，不读取或询问任何数据库凭据。准备时可提示先运行题面的 EXPLAIN 基线查询。

## 9. AI 执行脚本要点（供站内 AI 生成执行脚本）

仅在站内练习环境给出本题的 CREATE INDEX 语句和建前/建后 EXPLAIN 步骤。不要自动连接真实数据库、批量建索引或执行 DROP。

## 10. 安全边界与失败处理

若无法确认连接是内置练习库，停止执行并说明需要在站内演练环境操作。若计划输出与预期不同，保留原输出、确认数据库类型后再判断，不要通过删除其他索引或修改业务数据来“修复”。
