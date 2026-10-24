import type { Meta, StoryObj } from '@storybook/react-vite'
import { PopBlock } from '../blocks/PopBlock'
import { burundiPop } from '../data/samples/burundi'

const meta = {
  title: 'Blocks/Pop',
  component: PopBlock,
  args: burundiPop,
} satisfies Meta<typeof PopBlock>

export default meta
type Story = StoryObj<typeof meta>

export const Burundi: Story = {}
