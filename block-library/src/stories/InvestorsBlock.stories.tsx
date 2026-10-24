import type { Meta, StoryObj } from '@storybook/react-vite'
import { InvestorsBlock } from '../blocks/InvestorsBlock'
import { gabonInvestors } from '../data/samples/burundi'

const meta = {
  title: 'Blocks/Investors',
  component: InvestorsBlock,
  args: gabonInvestors,
} satisfies Meta<typeof InvestorsBlock>

export default meta
type Story = StoryObj<typeof meta>

export const Gabon: Story = {}
