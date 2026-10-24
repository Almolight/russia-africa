import type { Meta, StoryObj } from '@storybook/react-vite'
import { FoodBlock } from '../blocks/FoodBlock'
import { burundiFood } from '../data/samples/burundi'

const meta = {
  title: 'Blocks/Food',
  component: FoodBlock,
  args: burundiFood,
} satisfies Meta<typeof FoodBlock>

export default meta
type Story = StoryObj<typeof meta>

export const Burundi: Story = {}
export const NeedsReview: Story = {
  args: { status: 'review' },
}
