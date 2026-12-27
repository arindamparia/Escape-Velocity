import { engine, toggleTask } from '../lib/app'
import { taskById, taskLabel } from '../lib/plan'
import { Icon } from './Icon'

/** Quiet contextual return bar shown when the user jumped here from Today or an active task. */
export function ReturnBar({ taskId, show }: { taskId?: string; show?: boolean }) {
  if (!show && !taskId) return null
  const task = taskId ? taskById.get(taskId) : undefined
  const done = taskId ? engine.doneSet.value.has(taskId) : false
  return (
    <div class="returnbar noprint" role="navigation" aria-label="Return to Today">
      <a class="small" href="/">← Back to Today</a>
      {task ? (
        <>
          <span class="small muted">· Week {task.week} · {taskLabel(task.id)}</span>
          <span class="spacer" />
          <button
            type="button"
            class={`btn btn--small${done ? ' btn--ghost' : ''}`}
            aria-pressed={done}
            onClick={() => toggleTask(task.id)}
          >
            <Icon name="check" /> {done ? 'Done' : 'Mark task done'}
          </button>
        </>
      ) : null}
    </div>
  )
}
