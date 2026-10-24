import type { Meta, StoryObj } from '@storybook/react-vite'
import { AgroBlock } from '../blocks/AgroBlock'
import { burundiAgro } from '../data/samples/burundi'

const meta = {
  title: 'Blocks/Agro',
  component: AgroBlock,
  args: burundiAgro,
} satisfies Meta<typeof AgroBlock>

export default meta
type Story = StoryObj<typeof meta>

export const Burundi: Story = {}
