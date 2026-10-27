import type { ReactNode } from 'react'
import { useEmbed } from '../../embed/EmbedContext'
import { formatSourceLine } from '../../panel/localize'
import './BlockShell.css'
import { TextSwap } from '../../motion/TextSwap'

export type BlockStatus = 'draft' | 'review' | 'approved'

type Props = {
  /** Internal id from PPTX group name */
  id: string
  title?: string
  status?: BlockStatus
  width?: number | string
  height?: number | string
  source?: string
  children: ReactNode
  className?: string
}

const statusLabel: Record<BlockStatus, string> = {
  draft: 'черновик',
  review: 'на правках',
  approved: 'ок',
}

export function BlockShell({
  id,
  title,
  status = 'draft',
  width,
  height,
  source,
  children,
  className = '',
}: Props) {
  const embed = useEmbed()
  return (
    <article
      className={`block-shell status-${status} ${embed ? 'is-embed' : ''} ${className}`}
      style={{ width, height }}
      data-block-id={id}
    >
      {embed ? null : (
        <header className="block-shell__meta">
          <code className="block-shell__id">{id}</code>
          <span className={`block-shell__badge badge-${status}`}>{statusLabel[status]}</span>
        </header>
      )}
      {!embed && title ? <h3 className="block-shell__title"><TextSwap text={title} /></h3> : null}
      <div className="block-shell__body">{children}</div>
      {!embed && source ? (
        <footer className="block-shell__source">
          <TextSwap text={formatSourceLine(source)} />
        </footer>
      ) : null}
    </article>
  )
}
