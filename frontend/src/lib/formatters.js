export const avatarColors = ['#d7e8d7', '#f4dfc8', '#dce4f7', '#f2dce5', '#d9ece9', '#eee2cf']

export function formatMoney(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
}

export function formatDateTime(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function getInitials(name = '') {
  return name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
}

export function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('tripkhata-user') || 'null')
  } catch {
    return null
  }
}
