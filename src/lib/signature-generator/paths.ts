// Where the Signature Generator lives. Payload owns /admin, so every page here is under this prefix.
export const SG_PATH = '/signature-generator'
export const SG_ADMIN_PATH = `${SG_PATH}/admin`

/** An admin's view of one person's signature: /signature-generator/<email before the @>. */
export const profilePath = (email: string) => `${SG_PATH}/${encodeURIComponent(email.split('@')[0])}`
