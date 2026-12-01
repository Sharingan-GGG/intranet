import { describe, expect, it } from 'vitest'
import { adminRole, isSuperAdmin } from './roles'

describe('adminRole', () => {
  it('makes an intranet super-admin an owner, whatever the admins table says', () => {
    expect(adminRole(['super-admin'], null)).toBe('owner')
    expect(adminRole(['user', ' Super-Admin '], 'editor')).toBe('owner')
  })

  it('falls back to the admins table', () => {
    expect(adminRole(['user'], 'editor')).toBe('editor')
    expect(adminRole([], 'owner')).toBe('owner')
  })

  it("doesn't treat Payload's admin role as a portal admin", () => {
    expect(adminRole(['admin'], null)).toBeNull()
    expect(adminRole(['admin', 'editor'], undefined)).toBeNull()
  })

  it('fails closed on unknown table values', () => {
    expect(adminRole(['user'], 'superuser')).toBeNull()
    expect(adminRole(['user'], '')).toBeNull()
    expect(adminRole([null, undefined], null)).toBeNull()
  })
})

describe('isSuperAdmin', () => {
  it('is true only for super-admin', () => {
    expect(isSuperAdmin(['super-admin'])).toBe(true)
    expect(isSuperAdmin(['admin'])).toBe(false)
  })
})
