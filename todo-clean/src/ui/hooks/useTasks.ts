import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Task } from '../../domain/entities/Task'
import { LocalStorageTaskRepository } from '../../infrastructure/repositories/LocalStorageTaskRepository'
import { TaskUseCases } from '../../application/use-cases/TaskUseCases'

export const useTasks = () => {
  const [tasks, setTasks] = useState<Task[]>([])
  const [error, setError] = useState<string | null>(null)

  const useCases = useMemo(() => {
    const repository = new LocalStorageTaskRepository()
    return new TaskUseCases(repository)
  }, [])

  useEffect(() => {
    useCases
      .getTasks()
      .then(setTasks)
      .catch(() => setError('할 일을 불러오는데 실패했습니다.'))
  }, [useCases])

  const addTask = useCallback(
    async (title: string) => {
      try {
        const nextTasks = await useCases.addTask(title)
        setTasks(nextTasks)
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : '할 일 추가에 실패했습니다.')
      }
    },
    [useCases],
  )

  const toggleTask = useCallback(
    async (taskId: string) => {
      const nextTasks = await useCases.toggleTask(taskId)
      setTasks(nextTasks)
    },
    [useCases],
  )

  const removeTask = useCallback(
    async (taskId: string) => {
      const nextTasks = await useCases.removeTask(taskId)
      setTasks(nextTasks)
    },
    [useCases],
  )

  const clearCompleted = useCallback(async () => {
    const nextTasks = await useCases.clearCompleted()
    setTasks(nextTasks)
  }, [useCases])

  const activeCount = tasks.filter((task) => !task.completed).length
  const completedCount = tasks.length - activeCount

  return {
    tasks,
    activeCount,
    completedCount,
    error,
    addTask,
    toggleTask,
    removeTask,
    clearCompleted,
  }
}
