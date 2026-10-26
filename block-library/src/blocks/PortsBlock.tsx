import { TextSwap } from '../motion/TextSwap'
import type { Lang } from '../panel/types'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './PortsBlock.css'

export type PortCard = {
  name: string
  ships: string
  importShare: string
  exportShare: string
  /** Отраслевые группы на одной строке с буллетами. Нет у части портов. */
  groups?: string[]
  /** Текст вместо доли/групп (Килифи и т.п.). */
  note?: string
}

export type PortsBlockProps = {
  status?: BlockStatus
  title?: string
  caption: string
  subtitle: string
  ports: PortCard[]
  width?: number | string
  lang?: Lang
}

const SHARE_LINE: Record<Lang, (imp: string, exp: string) => string> = {
  ru: (imp, exp) => `Доля морского импорта – ${imp}, экспорта – ${exp}`,
  en: (imp, exp) => `Share of seaborne imports – ${imp}, exports – ${exp}`,
  fr: (imp, exp) => `Part des import. maritimes – ${imp}, export. – ${exp}`,
}

const GROUPS_LABEL: Record<Lang, string> = {
  ru: 'Основные проходящие отраслевые группы торговли:',
  en: 'Main product groups in transit:',
  fr: 'Principaux groupes de produits en transit :',
}

function AnchorIcon() {
  return (
    <svg className="ports__anchor" viewBox="0 0 64 64" aria-hidden="true">
      <path
        fill="currentColor"
        d="M57.584 42.1157 53.4839 34.3315C53.1538 33.7041 52.563 33.2797 51.8628 33.1679 51.1602 33.0536 50.4678 33.2739 49.958 33.767L43.6328 39.8827C43.1118 40.3866 42.9565 41.1444 43.2378 41.8124 43.5191 42.4804 44.1753 42.8827 44.894 42.8793L45.9062 42.851C44.4326 47.5248 40.6977 51.1513 35.9716 52.4931L35.9716 28.1518 41.4032 28.1518C43.6122 28.1518 45.4291 26.4995 45.5399 24.3896 45.5975 23.2871 45.2118 22.2407 44.454 21.4423 43.7069 20.6552 42.6566 20.204 41.5717 20.204L35.9716 20.204 35.9716 19.765C39.5971 17.9603 41.5815 13.9003 40.7279 9.8509 40.0096 6.4447 37.2294 3.699 33.8099 3.0189 31.139 2.4891 28.4144 3.161 26.3382 4.8651 24.2586 6.5721 23.0657 9.0897 23.0657 11.7713 23.0657 15.1922 24.9905 18.2601 28.0237 19.7654L28.0237 20.2039 22.5921 20.2039C20.3826 20.2039 18.5657 21.8562 18.4559 23.9656 18.3983 25.0677 18.7835 26.1145 19.5413 26.9129 20.2884 27.7 21.3392 28.1517 22.4241 28.1517L28.0237 28.1517 28.0237 52.493C23.2991 51.1517 19.5647 47.5262 18.0906 42.8538L19.0022 42.8792C19.7229 42.887 20.3772 42.4808 20.6584 41.8123 20.9396 41.1443 20.7844 40.3865 20.2634 39.8826L13.9382 33.7669C13.4279 33.2737 12.7341 33.0535 12.0334 33.1678 11.3332 33.2796 10.7424 33.7039 10.4123 34.3314L6.3122 42.1156C5.9743 42.7572 6.0632 43.5258 6.5393 44.0731 7.0154 44.62 7.7644 44.8153 8.446 44.5697L10.1633 43.9515C12.6613 53.8978 21.6648 60.9998 31.9978 60.9998 42.3132 60.9998 51.3137 53.9104 53.8245 43.9842L55.45 44.5696C56.1316 44.8152 56.8807 44.6199 57.3567 44.073 57.8328 43.5256 57.9216 42.7571 57.5838 42.1155ZM31.998 14.2331C30.641 14.2331 29.5367 13.1287 29.5367 11.7717 29.5367 10.4147 30.641 9.3099 31.998 9.3099 33.355 9.3099 34.4592 10.4142 34.4592 11.7717 34.4592 13.1292 33.355 14.2331 31.998 14.2331Z"
      />
    </svg>
  )
}

export function PortsBlock({
  status = 'draft',
  title = 'Порты',
  caption,
  subtitle,
  ports,
  width = 606,
  lang = 'ru',
}: PortsBlockProps) {
  return (
    <BlockShell id="ports" status={status} width={width} className="ports-block">
      <div className="ports">
        <h3 className="ports__title"><TextSwap text={title} /></h3>
        <p className="ports__caption"><TextSwap text={caption} /></p>
        {subtitle ? <div className="ports__sub"><TextSwap text={subtitle} /></div> : null}
        <ul className="ports__list">
          {ports.map((p, i) => (
            <li key={i} className="ports__item">
              <AnchorIcon />
              <div className="ports__body">
                <div className="ports__name">
                  <TextSwap text={`${p.name} (${p.ships})`} />
                </div>
                {p.importShare || p.exportShare ? (
                  <div className="ports__share">
                    <TextSwap text={SHARE_LINE[lang](p.importShare, p.exportShare)} />
                  </div>
                ) : null}
                {p.note ? (
                  <div className="ports__note"><TextSwap text={p.note} /></div>
                ) : null}
                {p.groups && p.groups.length > 0 ? (
                  <>
                    <div className="ports__groups-label">
                      <TextSwap text={GROUPS_LABEL[lang]} />
                    </div>
                    <div className="ports__groups">
                      {p.groups.map((g, gi) => (
                        <span key={gi} className="ports__group">
                          <span className="ports__dot">●</span>
                          <TextSwap text={g} />
                        </span>
                      ))}
                    </div>
                  </>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </BlockShell>
  )
}
