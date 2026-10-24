import type { Meta, StoryObj } from '@storybook/react-vite'
import { EnergyBlock } from '../blocks/EnergyBlock'
import { burundiEnergy } from '../data/samples/burundi'

const meta = {
  title: 'Blocks/Energy',
  component: EnergyBlock,
  args: burundiEnergy,
} satisfies Meta<typeof EnergyBlock>

export default meta
type Story = StoryObj<typeof meta>

export const Burundi: Story = {}
