import { useState, useEffect, useMemo } from "react";
import { Task } from "../../domain/entities/Task";
import { TaskUseCases } from "../../application/use-cases/TaskUseCases";
import { LocalStorageTaskRepository } from "../../infrastructure/repositories/LocalStorageTaskRepository";

export const useTasks = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  // Use cases are instantiated with a specific repository implementation.
  const taskUseCases = useMemo(() => {
    const repository = new LocalStorageTaskRepository();
    return new TaskUseCases(repository);
  }, []);

  const fetchTasks = async () => {
    setLoading(true);
    const result = await taskUseCases.getAllTasks();
    setTasks(result);
    setLoading(false);
  };

  useEffect(() => {
    fetchTasks();
  }, [taskUseCases]);

  const addTask = async (title: string) => {
    if (!title.trim()) return;
    const newTask = await taskUseCases.addTask(title);
    setTasks((prev) => [...prev, newTask]);
  };

  const toggleTask = async (task: Task) => {
    const updated = await taskUseCases.toggleTask(task);
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  };

  const deleteTask = async (id: string) => {
    await taskUseCases.deleteTask(id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  return { tasks, loading, addTask, toggleTask, deleteTask };
};
