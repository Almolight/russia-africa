import type { Meta, StoryObj } from '@storybook/react-vite'
import { PortsBlock } from '../blocks/PortsBlock'
import { egyptPorts } from '../data/samples/burundi'

const meta = {
  title: 'Blocks/Ports',
  component: PortsBlock,
  args: egyptPorts,
} satisfies Meta<typeof PortsBlock>

export default meta
type Story = StoryObj<typeof meta>

export const Egypt: Story = {}
