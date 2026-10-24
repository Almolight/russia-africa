import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './StubBlock.css'

export type StubBlockProps = {
  id: string
  title: string
  pptx: string
  frequency: string
  chart?: string
  status?: BlockStatus
  notes?: string
}

/** Placeholder until the real PPTX block is adapted */
export function StubBlock({
  id,
  title,
  pptx,
  frequency,
  chart,
  status = 'draft',
  notes,
}: StubBlockProps) {
  return (
    <BlockShell id={id} title={title} status={status} width={280} height={160}>
      <div className="stub">
        <p>
          <strong>PPTX:</strong> <code>{pptx}</code>
        </p>
        <p>
          <strong>Частота:</strong> {frequency}
        </p>
        {chart ? (
          <p>
            <strong>График:</strong> {chart}
          </p>
        ) : null}
        <p className="stub__wait">Ещё не адаптирован — ждёт переноса из слайда</p>
        {notes ? <p className="stub__notes">{notes}</p> : null}
      </div>
    </BlockShell>
  )
}
