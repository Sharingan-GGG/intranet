import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))
vi.mock('./pg', () => ({ query: vi.fn() }))
vi.mock('@/lib/google-admin', () => ({ getAdminAccessToken: vi.fn() }))

const { toPerson } = await import('./workspace')
const { staffToData } = await import('./db')

const google = {
  primaryEmail: 'Jo.Bloggs@complextravel.com.au',
  name: { givenName: 'Jo', familyName: 'Bloggs' },
  organizations: [{ title: 'Travel Consultant', primary: true }],
  phones: [{ type: 'mobile', value: '0400 000 000' }, { type: 'work', value: '08 8123 7123' }],
  orgUnitPath: '/Consultants',
  suspended: false,
  customSchemas: {
    Employee_Information: { Second_Phone: '0478 000 000', Working_Hours: 'Hours: Mon-Fri 9am - 5pm AEST', Photo: 'https://example.com/jo.png' },
  },
}

describe('toPerson', () => {
  it('maps Workspace fields and custom attributes to staff columns', () => {
    expect(toPerson(google)).toEqual({
      email: 'jo.bloggs@complextravel.com.au',
      first_name: 'Jo',
      last_name: 'Bloggs',
      job_title: 'Travel Consultant',
      phone: '08 8123 7123',
      direct_line: '0478 000 000',
      hours: 'Mon-Fri 9am - 5pm AEST',
      photo_url: 'https://example.com/jo.png',
      org_unit_path: '/Consultants',
      active: true,
    })
  })

  it('falls back to mobile, drops non-https photos, and marks suspended users inactive', () => {
    const p = toPerson({
      ...google,
      suspended: true,
      phones: [{ type: 'mobile', value: '0400 000 000' }],
      customSchemas: { Employee_Information: { Photo: 'http://example.com/jo.png' } },
    })
    expect(p).toMatchObject({ phone: '0400 000 000', direct_line: '', hours: '', photo_url: '', active: false })
  })

  it('prefers the Google profile photo at s400 over the custom Photo attribute', () => {
    const p = toPerson({ ...google, thumbnailPhotoUrl: 'https://lh3.googleusercontent.com/a-/ALV-Uj123=s96-c' })
    expect(p.photo_url).toBe('https://lh3.googleusercontent.com/a-/ALV-Uj123=s400')
  })

  it('keeps lh3.google.com/ao/ photos, resized to s400', () => {
    const p = toPerson({ ...google, thumbnailPhotoUrl: 'https://lh3.google.com/ao/AP2z123=s96-c' })
    expect(p.photo_url).toBe('https://lh3.google.com/ao/AP2z123=s400')
  })
})

describe('staffToData', () => {
  const person = toPerson(google)
  const brand = (phoneMode: 'labelled' | 'combined') =>
    ({ id: 'b', name: 'B', emailDomain: 'b.com.au', mainPhone: '1300 318 227', layout: { phoneMode } }) as never

  it('labelled brands: D: is the work phone, P: is the brand main number', () => {
    expect(staffToData(person, brand('labelled'))).toMatchObject({
      directLine: '08 8123 7123', phone: '1300 318 227', email: 'jo.bloggs@b.com.au',
    })
  })

  it('combined brands: work phone | second phone', () => {
    expect(staffToData(person, brand('combined'))).toMatchObject({ phone: '08 8123 7123', directLine: '0478 000 000' })
  })
})
