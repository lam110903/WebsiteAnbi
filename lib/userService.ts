// Dummy user service for demo
// In production, replace with real DB logic

const users: Array<{ id: string; coins: number }> = [
  { id: '123', coins: 0 },
]

export function addCoinsToUser(userId: string, coins: number) {
  const user = users.find(u => u.id === userId)
  if (user) {
    user.coins += coins
    return user
  }
  return null
}

export function getUser(userId: string) {
  return users.find(u => u.id === userId)
}
