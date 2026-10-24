import type { Meta, StoryObj } from '@storybook/react-vite'
import { WaterBlock } from '../blocks/WaterBlock'
import { burundiWater } from '../data/samples/burundi'

const meta = {
  title: 'Blocks/Water',
  component: WaterBlock,
  args: burundiWater,
} satisfies Meta<typeof WaterBlock>

export default meta
type Story = StoryObj<typeof meta>

export const Burundi: Story = {}
