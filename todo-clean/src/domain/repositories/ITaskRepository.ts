import type { Task } from '../entities/Task'

export interface ITaskRepository {
  getAll(): Promise<Task[]>
  saveAll(tasks: Task[]): Promise<void>
}
