import './App.css'
import { TaskForm } from './ui/components/TaskForm'
import { TaskList } from './ui/components/TaskList'
import { useTasks } from './ui/hooks/useTasks'

function App() {
  const {
    tasks,
    activeCount,
    completedCount,
    error,
    addTask,
    toggleTask,
    removeTask,
    clearCompleted,
  } = useTasks()

  return (
    <main className="app">
      <section className="card">
        <header className="header">
          <h1>Clean TodoList</h1>
          <p>클린 아키텍처 기반 할 일 관리</p>
        </header>

        <TaskForm onSubmit={addTask} />
        {error ? <p className="errorMessage">{error}</p> : null}
        <TaskList tasks={tasks} onToggle={toggleTask} onRemove={removeTask} />

        <div className="summary">
          <span>남은 할 일: {activeCount}</span>
          <span>완료됨: {completedCount}</span>
        </div>

        <button
          type="button"
          className="clearButton"
          onClick={clearCompleted}
          disabled={completedCount === 0}
        >
          완료 항목 삭제
        </button>
      </section>
    </main>
  )
}

export default App
