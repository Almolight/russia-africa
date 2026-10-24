import { CATALOG } from '../data/catalog'
import {
  AgroBlock,
  ChromeCountry,
  ChromeSidebar,
  EduBlock,
  DebtBlock,
  EnergyBlock,
  FoodBlock,
  GdpBlock,
  HealthBlock,
  InvestorsBlock,
  MetricTile,
  PopBlock,
  PortsBlock,
  RailsBlock,
  RoadsBlock,
  StubBlock,
  TopComBlock,
  TourismBlock,
  ImportBlock,
  WaterBlock,
} from '../blocks'
import {
  burundiAgro,
  burundiEdu,
  burundiEnergy,
  burundiFood,
  burundiHealth,
  burundiPop,
  burundiSidebar,
  burundiTopCom,
  burundiWater,
  egyptPorts,
  ethiopiaTourism,
  egyptRails,
  egyptRoads,
  gabonDebt,
  gabonInvestors,
  malawiGdp,
  ethiopiaImport,
} from '../data/samples/burundi'
import { ZoomableBlock } from '../components/ZoomableBlock'
import '../stories/gallery.css'

const ADAPTED_IDS = new Set([
  'food',
  'water',
  'agro',
  'energy',
  'pop',
  'edu',
  'health',
  'top-com',
  'ports',
  'rails',
  'roads',
  'investors',
  'debt',
  'gdp',
  'tourism',
  'import',
  'chrome-country',
  'chrome-sidebar',
  'metric-tile',
])

export function GalleryPage() {
  const adapted = CATALOG.filter((c) => ADAPTED_IDS.has(c.id))
  const stubs = CATALOG.filter((c) => !ADAPTED_IDS.has(c.id))

  return (
    <div className="gallery">
      <header className="gallery__hero">
        <h1>Библиотека блоков · Россия–Африка</h1>
        <p>
          Клик по блоку — зум на весь экран. Esc / клик по фону / × — закрыть. Править:{' '}
          <code>src/blocks/</code>.
        </p>
        <div className="gallery__stats">
          <span>всего {CATALOG.length}</span>
          <span>адаптировано {adapted.length}</span>
          <span>ожидают {stubs.length}</span>
        </div>
      </header>

      <section>
        <h2>Каркас</h2>
        <div className="gallery__row">
          <ZoomableBlock label="Заголовок страны">
            <ChromeCountry name="БУРУНДИ" />
          </ZoomableBlock>
          <ZoomableBlock label="Сайдбар">
            <ChromeSidebar directions={burundiSidebar.directions} />
          </ZoomableBlock>
        </div>
      </section>

      <section>
        <h2>Продовольствие / вода / агро</h2>
        <div className="gallery__row">
          <ZoomableBlock label="Агро">
            <AgroBlock {...burundiAgro} />
          </ZoomableBlock>
          <ZoomableBlock label="Пищевая энергия">
            <FoodBlock {...burundiFood} />
          </ZoomableBlock>
          <ZoomableBlock label="Вода">
            <WaterBlock {...burundiWater} />
          </ZoomableBlock>
        </div>
      </section>

      <section>
        <h2>Энергетика</h2>
        <div className="gallery__row">
          <ZoomableBlock label="Электроэнергия">
            <EnergyBlock {...burundiEnergy} />
          </ZoomableBlock>
        </div>
      </section>

      <section>
        <h2>Человек</h2>
        <div className="gallery__row">
          <ZoomableBlock label="Население">
            <PopBlock {...burundiPop} />
          </ZoomableBlock>
          <ZoomableBlock label="Образование">
            <EduBlock {...burundiEdu} />
          </ZoomableBlock>
          <ZoomableBlock label="Здравоохранение">
            <HealthBlock {...burundiHealth} />
          </ZoomableBlock>
        </div>
      </section>

      <section>
        <h2>Торговля / логистика / финансы</h2>
        <div className="gallery__row">
          <ZoomableBlock label="Добывающий сектор">
            <TopComBlock {...burundiTopCom} />
          </ZoomableBlock>
          <ZoomableBlock label="Автодороги">
            <RoadsBlock {...egyptRoads} />
          </ZoomableBlock>
          <ZoomableBlock label="Порты">
            <PortsBlock {...egyptPorts} />
          </ZoomableBlock>
          <ZoomableBlock label="Железные дороги">
            <RailsBlock {...egyptRails} />
          </ZoomableBlock>
          <ZoomableBlock label="Инвесторы">
            <InvestorsBlock {...gabonInvestors} />
          </ZoomableBlock>
          <ZoomableBlock label="Финансы">
            <DebtBlock {...gabonDebt} />
          </ZoomableBlock>
          <ZoomableBlock label="Темпы роста ВВП · Малави">
            <GdpBlock {...malawiGdp} />
          </ZoomableBlock>
          <ZoomableBlock label="Импорт · Эфиопия">
            <ImportBlock {...ethiopiaImport} />
          </ZoomableBlock>
        </div>
      </section>

      <section>
        <h2>Туризм</h2>
        <div className="gallery__row">
          <ZoomableBlock label="Туризм · Эфиопия">
            <TourismBlock {...ethiopiaTourism} />
          </ZoomableBlock>
        </div>
      </section>

      <section>
        <h2>KPI-плитка</h2>
        <div className="gallery__row">
          <ZoomableBlock label="KPI-плитка">
            <div style={{ width: 160 }}>
              <MetricTile
                value="20%"
                label="Доступ к э/э, % населения"
                rank="50/54"
                year="2024 г."
              />
            </div>
          </ZoomableBlock>
        </div>
      </section>

      <section>
        <h2>Ещё не адаптированы</h2>
        <div className="gallery__row">
          {stubs.map((s) => (
            <ZoomableBlock key={s.id} label={s.name}>
              <StubBlock
                id={s.pptx}
                title={s.name}
                pptx={s.pptx}
                frequency={s.frequency}
                chart={s.chart}
                status={s.status}
                notes={s.notes}
              />
            </ZoomableBlock>
          ))}
        </div>
      </section>

      <section>
        <h2>Каталог</h2>
        <table className="gallery__table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Название</th>
              <th>PPTX</th>
              <th>Частота</th>
              <th>Статус</th>
            </tr>
          </thead>
          <tbody>
            {CATALOG.map((c) => (
              <tr key={c.id}>
                <td>
                  <code>{c.id}</code>
                </td>
                <td>{c.name}</td>
                <td>
                  <code>{c.pptx}</code>
                </td>
                <td>{c.frequency}</td>
                <td>{c.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}
