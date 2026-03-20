import type { Task } from '../../domain/entities/Task'
import type { ITaskRepository } from '../../domain/repositories/ITaskRepository'

const STORAGE_KEY = 'clean-arch-tasks'

export class LocalStorageTaskRepository implements ITaskRepository {
  async getAll(): Promise<Task[]> {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return []
    }

    try {
      const parsed = JSON.parse(raw) as Task[]
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }

  async saveAll(tasks: Task[]): Promise<void> {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
  }
}
