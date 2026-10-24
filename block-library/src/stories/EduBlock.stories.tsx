import type { Meta, StoryObj } from '@storybook/react-vite'
import { EduBlock } from '../blocks/EduBlock'
import { burundiEdu } from '../data/samples/burundi'

const meta = {
  title: 'Blocks/Edu',
  component: EduBlock,
  args: burundiEdu,
} satisfies Meta<typeof EduBlock>

export default meta
type Story = StoryObj<typeof meta>

export const Burundi: Story = {}
