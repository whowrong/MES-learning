# 追溯报工：用工单号缩小扫描范围

## 1. 题目目标与业务背景

客户追查某张工单的报工明细，并按报工时间筛选和排序。建立 `(wo_no, report_time)` 复合索引，用 EXPLAIN 前后对比验证查询计划。题目标题：追溯报工：用工单号缩小扫描范围。

## 2. 涉及的数据表或服务

内置 SQLite 练习库的 `work_reports(wo_no, report_time, report_id, qty_ok)`。

## 3. 需要的账号与权限

不需要额外账号或外部数据库权限；只使用站内内置练习库。

## 4. 环境要求（演练专用）

本题仅在演练专用的内置 SQLite 练习库执行，不要把题目 SQL 复制到客户或生产数据库。

### 4.1 规格基线

使用站内数据库实操营当前内置练习库。练习数据固定，查询计划变化可重复观察。

### 4.2 额外要求

先记录没有该索引时的 EXPLAIN 输出，再执行创建索引并运行同一查询。预计索引查找会使用工单号等值条件和报工时间范围条件。

### 4.3 破坏性提示

`CREATE INDEX` 不修改报工明细，但会改变内置库结构并占用空间。`IF NOT EXISTS` 允许安全重跑。要重新观察建前计划，只能重置内置练习库；重置会丢弃该内置库里的改动，不要对真实数据库执行重置。

## 5. 标准步骤

1. 运行题面给出的 `EXPLAIN QUERY PLAN`，观察 `work_reports` 的扫描方式。
2. 在演练专用 SQLite 库执行：`CREATE INDEX IF NOT EXISTS idx_reports_wo_time ON work_reports(wo_no, report_time)`。
3. 再运行原来的 `EXPLAIN QUERY PLAN`，确认计划通过 `idx_reports_wo_time` 查找。
4. 提交站内校验，确认索引确实存在。

## 6. 验收标准（可机器判定）

可机器判定条件：`work_reports` 上存在一个非唯一索引，列顺序恰为 `(wo_no, report_time)`（索引名自取，站内校验按表与列顺序核实，不认死某个名字）。站内校验 SQL（返回 `n = 1`）：`SELECT CASE WHEN COUNT(*) >= 1 THEN 1 ELSE 0 END AS n FROM pragma_index_list('work_reports') il WHERE il."unique" = 0 AND (SELECT group_concat(name, ',') FROM (SELECT name FROM pragma_index_info(il.name) ORDER BY seqno)) = 'wo_no,report_time'`。同时比较建前/建后的 EXPLAIN 输出；题库判分核实索引存在，不对小型练习数据虚报性能收益。

## 7. 常见错误与排查提示

- 索引列顺序要匹配查询形状：这里先按 `wo_no` 等值定位，再按 `report_time` 范围过滤与排序。
- 若计划没使用索引，确认当前连的是内置 SQLite、SQL 中没有改写为不匹配的条件，并检查索引是否创建成功。
- 不同数据库的执行计划文字及优化器选择不同；客户环境需用对应数据库版本重新验证。

## 8. AI 环境准备步骤（供站内 AI 生成准备脚本）

只使用站内内置 SQLite 练习库，不创建外部连接，不读取或索要数据库凭据。准备时可先提示运行原查询的 EXPLAIN 基线。

## 9. AI 执行脚本要点（供站内 AI 生成执行脚本）

仅在站内练习环境给出本题的 CREATE INDEX 和建前/建后 EXPLAIN 步骤；不要自动连接真实数据库、修改报工行或删除其他索引。

## 10. 安全边界与失败处理

若无法确认连接是内置练习库，停止执行并说明需要在站内演练环境操作。若 EXPLAIN 不同于预期，先记录数据库版本与输出再分析，不要对真实数据尝试建索引或删索引。
