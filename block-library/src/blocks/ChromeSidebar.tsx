import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './ChromeSidebar.css'

export type ChromeSidebarProps = {
  status?: BlockStatus
  directions: string[]
  brand?: string
}

export function ChromeSidebar({
  status = 'draft',
  directions,
  brand = 'РОССИЯ–АФРИКА · МОСКВА 2026',
}: ChromeSidebarProps) {
  return (
    <BlockShell id="sidebar" status={status} width={220} height={420} className="chrome-sidebar-wrap">
      <aside className="chrome-sidebar">
        <div className="chrome-sidebar__brand">{brand}</div>
        <h2 className="chrome-sidebar__title">Перспективные направления для сотрудничества</h2>
        <div className="chrome-sidebar__dirs">
          {directions.map((d) => (
            <div key={d} className="chrome-sidebar__dir">
              {d}
            </div>
          ))}
        </div>
      </aside>
    </BlockShell>
  )
}
