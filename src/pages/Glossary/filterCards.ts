/** 术语搜索过滤：按术语名、车间大白话、知识点编号匹配（大小写不敏感） */
export function filterCards<T extends { term: string; dialect: string; knowledge_id: string }>(cards: T[], query: string): T[] {
  const q = query.trim().toLowerCase()
  if (!q) return cards
  return cards.filter(
    (c) => c.term.toLowerCase().includes(q) || c.dialect.toLowerCase().includes(q) || c.knowledge_id.toLowerCase().includes(q),
  )
}
