import { useState } from 'react'
import type { FormEvent } from 'react'

interface TaskFormProps {
  onSubmit: (title: string) => Promise<void>
}

export const TaskForm = ({ onSubmit }: TaskFormProps) => {
  const [title, setTitle] = useState('')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!title.trim()) {
      return
    }
    await onSubmit(title)
    setTitle('')
  }

  return (
    <form className="taskForm" onSubmit={handleSubmit}>
      <input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="할 일을 입력하세요"
        aria-label="할 일 입력"
      />
      <button type="submit">추가</button>
    </form>
  )
}
