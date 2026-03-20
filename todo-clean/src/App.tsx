import React from "react";
import { useTasks } from "./ui/hooks/useTasks";
import { TaskForm } from "./ui/components/TaskForm";
import { TaskList } from "./ui/components/TaskList";
import "./index.css";

const App: React.FC = () => {
  const { tasks, loading, addTask, toggleTask, deleteTask } = useTasks();

  return (
    <div className="container">
      <header>
        <h1>Clean To-Do</h1>
        <p className="subtitle">Clean Architecture with React & TS</p>
      </header>
      <main>
        <TaskForm onAdd={addTask} />
        {loading ? (
          <p className="loading-message">Loading tasks...</p>
        ) : (
          <TaskList
            tasks={tasks}
            onToggle={toggleTask}
            onDelete={deleteTask}
          />
        )}
      </main>
      <footer>
        <p>© 2026 Clean Architecture To-Do</p>
      </footer>
    </div>
  );
};

export default App;
