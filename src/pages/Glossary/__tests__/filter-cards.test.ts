import { describe, expect, it } from "vitest"
import { filterCards } from "../filterCards"

const cards = [
  { term: "库存准确率", dialect: "系统里的数和仓库里的实物，对得上几成", knowledge_id: "K8-3" },
  { term: "索引", dialect: "给查表装目录", knowledge_id: "K11-2" },
  { term: "慢查询", dialect: "查得久就是慢查询", knowledge_id: "K11-3" },
  { term: "主数据", dialect: "一切账的底账", knowledge_id: "K2-6" },
]

describe("术语搜索过滤", () => {
  it("空查询返回全部", () => {
    expect(filterCards(cards, "")).toHaveLength(4)
    expect(filterCards(cards, "  ")).toHaveLength(4)
  })
  it("按术语名匹配", () => {
    expect(filterCards(cards, "库存").map((c) => c.term)).toEqual(["库存准确率"])
  })
  it("按大白话匹配", () => {
    expect(filterCards(cards, "目录").map((c) => c.term)).toEqual(["索引"])
  })
  it("按知识点编号匹配且大小写不敏感", () => {
    expect(filterCards(cards, "k11").map((c) => c.term)).toEqual(["索引", "慢查询"])
  })
  it("无匹配返回空数组", () => {
    expect(filterCards(cards, "不存在的词")).toEqual([])
  })
})
