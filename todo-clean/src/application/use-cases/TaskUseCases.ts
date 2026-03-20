import { Task } from "../../domain/entities/Task";
import { ITaskRepository } from "../../domain/repositories/ITaskRepository";

export class TaskUseCases {
  constructor(private repository: ITaskRepository) {}

  async getAllTasks(): Promise<Task[]> {
    return await this.repository.getAll();
  }

  async addTask(title: string): Promise<Task> {
    const newTask: Task = {
      id: crypto.randomUUID(),
      title,
      completed: false,
      createdAt: Date.now(),
    };
    await this.repository.add(newTask);
    return newTask;
  }

  async toggleTask(task: Task): Promise<Task> {
    const updatedTask = { ...task, completed: !task.completed };
    await this.repository.update(updatedTask);
    return updatedTask;
  }

  async deleteTask(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
