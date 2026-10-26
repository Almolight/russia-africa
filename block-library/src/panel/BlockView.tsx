import { AgroBlock, type AgroBlockProps } from '../blocks/AgroBlock'
import { DebtBlock, type DebtBlockProps } from '../blocks/DebtBlock'
import { EduBlock, type EduBlockProps } from '../blocks/EduBlock'
import { EnergyBlock, type EnergyBlockProps } from '../blocks/EnergyBlock'
import { FoodBlock, type FoodBlockProps } from '../blocks/FoodBlock'
import { GdpBlock, type GdpBlockProps } from '../blocks/GdpBlock'
import { HealthBlock, type HealthBlockProps } from '../blocks/HealthBlock'
import { ImportBlock, type ImportBlockProps } from '../blocks/ImportBlock'
import { InvestorsBlock, type InvestorsBlockProps } from '../blocks/InvestorsBlock'
import { PopBlock, type PopBlockProps } from '../blocks/PopBlock'
import { PortsBlock, type PortsBlockProps } from '../blocks/PortsBlock'
import { RailsBlock, type RailsBlockProps } from '../blocks/RailsBlock'
import { RoadsBlock, type RoadsBlockProps } from '../blocks/RoadsBlock'
import { TopComBlock, type TopComBlockProps } from '../blocks/TopComBlock'
import { TourismBlock, type TourismBlockProps } from '../blocks/TourismBlock'
import { WaterBlock, type WaterBlockProps } from '../blocks/WaterBlock'
import {
  AgroAltBlock,
  type AgroAltProps,
  DigitBlock,
  type DigitBlockProps,
  FoodAltBlock,
  type FoodAltProps,
  PortsAltBlock,
  type PortsAltProps,
  IslandsBlock,
  type IslandsProps,
  RailsAltBlock,
  type RailsAltProps,
  StrEconBlock,
  type StrEconProps,
  TopComAltBlock,
  type TopComAltProps,
  TreemapCell,
} from './AltBlocks'
import { localizeDeep } from './localize'
import type { DeckBlock, Lang } from './types'

function asProps<T>(props: Record<string, unknown>) {
  return props as T
}

export function BlockView({
  block,
  lang = 'ru',
  width,
  height,
  underSection = false,
}: {
  block: DeckBlock
  lang?: Lang
  width: number
  height: number
  underSection?: boolean
}) {
  const p = localizeDeep(block.props, lang)
  switch (block.type) {
    case 'food':
      return (
        <FoodBlock
          {...asProps<FoodBlockProps>(p)}
          status="approved"
          width={width}
          height={height}
          totalUnit={lang === 'ru' ? 'ккал' : 'kcal'}
        />
      )
    case 'water':
      return (
        <WaterBlock
          {...asProps<WaterBlockProps>(p)}
          status="approved"
          width={width}
          height={height}
          underSection={underSection}
        />
      )
    case 'agro':
      return <AgroBlock {...asProps<AgroBlockProps>(p)} status="approved" width={width} height={height} />
    case 'energy':
      return <EnergyBlock {...asProps<EnergyBlockProps>(p)} status="approved" width={width} />
    case 'pop':
      return (
        <PopBlock
          {...asProps<PopBlockProps>(p)}
          status="approved"
          width={width}
          height={height}
          variant={block.w < 2.6 ? 'narrow' : 'wide'}
        />
      )
    case 'edu':
      return <EduBlock {...asProps<EduBlockProps>(p)} status="approved" width={width} height={height} />
    case 'health':
      return <HealthBlock {...asProps<HealthBlockProps>(p)} status="approved" width={width} height={height} />
    case 'top-com':
      return <TopComBlock {...asProps<TopComBlockProps>(p)} status="approved" width={width} height={height} />
    case 'roads':
      return <RoadsBlock {...asProps<RoadsBlockProps>(p)} status="approved" width={width} />
    case 'rails':
      return <RailsBlock {...asProps<RailsBlockProps>(p)} status="approved" width={width} />
    case 'ports':
      return (
        <PortsBlock {...asProps<PortsBlockProps>(p)} status="approved" width={width} lang={lang} />
      )
    case 'tourism':
      return <TourismBlock {...asProps<TourismBlockProps>(p)} status="approved" width={width} />
    case 'import':
      return <ImportBlock {...asProps<ImportBlockProps>(p)} status="approved" width={width} height={height} />
    case 'investors':
      return (
        <InvestorsBlock
          {...asProps<InvestorsBlockProps>(p)}
          status="approved"
          width={width}
          height={height}
        />
      )
    case 'gdp':
      return <GdpBlock {...asProps<GdpBlockProps>(p)} status="approved" width={width} height={height} />
    case 'debt':
      return (
        <DebtBlock
          {...asProps<DebtBlockProps>(p)}
          status="approved"
          width={width}
          height={height}
        />
      )
    case 'digit':
      return <DigitBlock {...asProps<DigitBlockProps>(p)} width={width} height={height} />
    case 'food-alt':
      return (
        <FoodAltBlock {...asProps<FoodAltProps>(p)} status="approved" width={width} height={height} />
      )
    case 'agro-alt':
      return (
        <AgroAltBlock {...asProps<AgroAltProps>(p)} status="approved" width={width} height={height} />
      )
    case 'rails-alt':
      return <RailsAltBlock {...asProps<RailsAltProps>(p)} width={width} height={height} />
    case 'ports-alt':
      return <PortsAltBlock {...asProps<PortsAltProps>(p)} width={width} height={height} />
    case 'top-com-alt':
      return <TopComAltBlock {...asProps<TopComAltProps>(p)} width={width} height={height} />
    case 'str-econ':
      return <StrEconBlock {...asProps<StrEconProps>(p)} width={width} height={height} />
    case 'islands':
      return <IslandsBlock {...asProps<IslandsProps>(p)} width={width} height={height} />
    case 'treemap-cell':
      return (
        <TreemapCell
          text={typeof p.text === 'string' ? p.text : ''}
          fill={typeof p.fill === 'string' ? p.fill : undefined}
          color={typeof p.color === 'string' ? p.color : undefined}
          width={width}
          height={height}
        />
      )
    case 'map':
      return (
        <img
          className="country-map"
          src={typeof p.src === 'string' ? p.src : ''}
          alt=""
          width={width}
          height={height}
          style={{ width, height, objectFit: 'contain', display: 'block' }}
          draggable={false}
        />
      )
    default:
      return null
  }
}
