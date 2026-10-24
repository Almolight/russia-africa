import type { Meta, StoryObj } from '@storybook/react-vite'
import { ImportBlock } from '../blocks/ImportBlock'
import { ethiopiaImport } from '../data/samples/burundi'

const meta = {
  title: 'Blocks/Import',
  component: ImportBlock,
  args: ethiopiaImport,
} satisfies Meta<typeof ImportBlock>

export default meta
type Story = StoryObj<typeof meta>

export const Ethiopia: Story = {}
