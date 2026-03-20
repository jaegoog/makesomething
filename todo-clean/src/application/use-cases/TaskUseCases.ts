import { createTask, type Task } from '../../domain/entities/Task'
import type { ITaskRepository } from '../../domain/repositories/ITaskRepository'

export class TaskUseCases {
  private readonly repository: ITaskRepository

  constructor(repository: ITaskRepository) {
    this.repository = repository
  }

  async getTasks(): Promise<Task[]> {
    return this.repository.getAll()
  }

  async addTask(title: string): Promise<Task[]> {
    if (!title.trim()) {
      throw new Error('할 일 내용을 입력해주세요.')
    }

    const tasks = await this.repository.getAll()
    const newTask = createTask(title)
    const nextTasks = [newTask, ...tasks]
    await this.repository.saveAll(nextTasks)
    return nextTasks
  }

  async toggleTask(taskId: string): Promise<Task[]> {
    const tasks = await this.repository.getAll()
    const nextTasks = tasks.map((task) =>
      task.id === taskId ? { ...task, completed: !task.completed } : task,
    )
    await this.repository.saveAll(nextTasks)
    return nextTasks
  }

  async removeTask(taskId: string): Promise<Task[]> {
    const tasks = await this.repository.getAll()
    const nextTasks = tasks.filter((task) => task.id !== taskId)
    await this.repository.saveAll(nextTasks)
    return nextTasks
  }

  async clearCompleted(): Promise<Task[]> {
    const tasks = await this.repository.getAll()
    const nextTasks = tasks.filter((task) => !task.completed)
    await this.repository.saveAll(nextTasks)
    return nextTasks
  }
}
