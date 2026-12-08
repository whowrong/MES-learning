import { describe, expect, it } from "vitest"
import {
  isAdminId,
  MARIN_DEV_ID,
  MONIKA_ID,
  QUESTION_QUALITY_STANDARD,
  validateRegisterInput,
} from "../adminApi"

describe("isAdminId", () => {
  it("only accepts the two admin ids", () => {
    expect(isAdminId(MONIKA_ID)).toBe(true)
    expect(isAdminId(MARIN_DEV_ID)).toBe(true)
    expect(isAdminId("someone-else")).toBe(false)
    expect(isAdminId(null)).toBe(false)
    expect(isAdminId(undefined)).toBe(false)
    expect(isAdminId("")).toBe(false)
  })
})

describe("validateRegisterInput", () => {
  const valid = {
    username: "test_user1",
    email: "test@example.com",
    password: "password123",
    confirmPassword: "password123",
  }
  it("accepts a well-formed registration", () => {
    expect(validateRegisterInput(valid)).toBeNull()
  })
  it("rejects short or malformed usernames", () => {
    expect(validateRegisterInput({ ...valid, username: "ab" })).toMatch(/用户名/)
    expect(validateRegisterInput({ ...valid, username: "has space" })).toMatch(/用户名/)
  })
  it("rejects malformed emails", () => {
    expect(validateRegisterInput({ ...valid, email: "not-an-email" })).toMatch(/邮箱/)
  })
  it("rejects short passwords and mismatched confirmation", () => {
    expect(validateRegisterInput({ ...valid, password: "short", confirmPassword: "short" })).toMatch(/密码/)
    expect(validateRegisterInput({ ...valid, confirmPassword: "different123" })).toMatch(/不一致/)
  })
})

describe("QUESTION_QUALITY_STANDARD", () => {
  it("states the practitioner-first rule: real scenarios, business rationale, no wordplay or rote memorization", () => {
    expect(QUESTION_QUALITY_STANDARD).toContain("贴近现实")
    expect(QUESTION_QUALITY_STANDARD).toContain("从业者")
    expect(QUESTION_QUALITY_STANDARD).toContain("业务道理")
    expect(QUESTION_QUALITY_STANDARD).toContain("抠字眼")
    expect(QUESTION_QUALITY_STANDARD).toContain("纯记忆定义")
  })
})
