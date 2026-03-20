export interface Task {
  id: string
  title: string
  completed: boolean
  createdAt: string
}

export const createTask = (title: string): Task => {
  const trimmedTitle = title.trim()
  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`

  return {
    id,
    title: trimmedTitle,
    completed: false,
    createdAt: new Date().toISOString(),
  }
}
