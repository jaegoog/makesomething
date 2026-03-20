import type { Task } from '../../domain/entities/Task'
import { TaskItem } from './TaskItem'

interface TaskListProps {
  tasks: Task[]
  onToggle: (taskId: string) => Promise<void>
  onRemove: (taskId: string) => Promise<void>
}

export const TaskList = ({ tasks, onToggle, onRemove }: TaskListProps) => {
  if (tasks.length === 0) {
    return <p className="empty">아직 등록된 할 일이 없습니다.</p>
  }

  return (
    <ul className="taskList">
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          onToggle={onToggle}
          onRemove={onRemove}
        />
      ))}
    </ul>
  )
}
