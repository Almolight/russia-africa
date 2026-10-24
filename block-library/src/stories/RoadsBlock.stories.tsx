import type { Meta, StoryObj } from '@storybook/react-vite'
import { RoadsBlock } from '../blocks/RoadsBlock'
import { egyptRoads } from '../data/samples/burundi'

const meta = {
  title: 'Blocks/Roads',
  component: RoadsBlock,
  args: egyptRoads,
} satisfies Meta<typeof RoadsBlock>

export default meta
type Story = StoryObj<typeof meta>

export const Egypt: Story = {}
