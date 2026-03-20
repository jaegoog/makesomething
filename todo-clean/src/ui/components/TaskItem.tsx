import type { Task } from '../../domain/entities/Task'

interface TaskItemProps {
  task: Task
  onToggle: (taskId: string) => Promise<void>
  onRemove: (taskId: string) => Promise<void>
}

export const TaskItem = ({ task, onToggle, onRemove }: TaskItemProps) => {
  return (
    <li className="taskItem">
      <label>
        <input
          type="checkbox"
          checked={task.completed}
          onChange={() => void onToggle(task.id)}
        />
        <span className={task.completed ? 'done' : ''}>{task.title}</span>
      </label>
      <button type="button" onClick={() => void onRemove(task.id)}>
        삭제
      </button>
    </li>
  )
}
