import type { Meta, StoryObj } from '@storybook/react-vite'
import { HealthBlock } from '../blocks/HealthBlock'
import { burundiHealth } from '../data/samples/burundi'

const meta = {
  title: 'Blocks/Health',
  component: HealthBlock,
  args: burundiHealth,
} satisfies Meta<typeof HealthBlock>

export default meta
type Story = StoryObj<typeof meta>

export const Burundi: Story = {}
