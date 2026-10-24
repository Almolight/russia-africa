import type { Meta, StoryObj } from '@storybook/react-vite'
import { TopComBlock } from '../blocks/TopComBlock'
import { burundiTopCom } from '../data/samples/burundi'

const meta = {
  title: 'Blocks/TopCom',
  component: TopComBlock,
  args: burundiTopCom,
} satisfies Meta<typeof TopComBlock>

export default meta
type Story = StoryObj<typeof meta>

export const Burundi: Story = {}
