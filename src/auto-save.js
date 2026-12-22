const key = 'rainline:auto-save'
export const validInitials = (name) => typeof name === 'string' && /^[A-Z0-9]{3}$/.test(name)

export function readAutoSave() {
  let saved, previousName
  try { saved = JSON.parse(localStorage.getItem(key)) } catch {}
  // Reuse the initials remembered by the shared records client, including offline.
  try { previousName = localStorage.getItem('3d-games.name.v1') } catch {}
  return {
    enabled: saved?.enabled !== false,
    name: validInitials(saved?.name) ? saved.name : validInitials(previousName) ? previousName : 'YOU',
  }
}

export function saveAutoSave(settings) {
  try { localStorage.setItem(key, JSON.stringify(settings)) } catch {}
}
