const cursorClaims = new Map()
let nextCursorClaimId = 0

function applyCursor() {
  const activeClaims = Array.from(cursorClaims.values())
  document.body.style.cursor = activeClaims.at(-1) ?? ''
}

export function requestCursor(cursor) {
  const id = nextCursorClaimId
  nextCursorClaimId += 1
  cursorClaims.set(id, cursor)
  applyCursor()

  return () => {
    cursorClaims.delete(id)
    applyCursor()
  }
}
