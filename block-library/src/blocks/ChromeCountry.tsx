import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './ChromeCountry.css'

export type ChromeCountryProps = {
  status?: BlockStatus
  name: string
}

export function ChromeCountry({ status = 'draft', name }: ChromeCountryProps) {
  return (
    <BlockShell id="country" status={status} width={420}>
      <h1 className="chrome-country__name">{name}</h1>
    </BlockShell>
  )
}
