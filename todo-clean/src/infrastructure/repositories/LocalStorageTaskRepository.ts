import { Task } from "../../domain/entities/Task";
import { ITaskRepository } from "../../domain/repositories/ITaskRepository";

const STORAGE_KEY = "clean-todo-tasks";

export class LocalStorageTaskRepository implements ITaskRepository {
  async getAll(): Promise<Task[]> {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  }

  async add(task: Task): Promise<void> {
    const tasks = await this.getAll();
    tasks.push(task);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  async update(updatedTask: Task): Promise<void> {
    const tasks = await this.getAll();
    const index = tasks.findIndex((t) => t.id === updatedTask.id);
    if (index !== -1) {
      tasks[index] = updatedTask;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    }
  }

  async delete(id: string): Promise<void> {
    const tasks = await this.getAll();
    const filteredTasks = tasks.filter((t) => t.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filteredTasks));
  }
}
