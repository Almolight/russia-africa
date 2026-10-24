import type { Meta, StoryObj } from '@storybook/react-vite'
import { ChromeCountry } from '../blocks/ChromeCountry'
import { ChromeSidebar } from '../blocks/ChromeSidebar'
import { burundiSidebar } from '../data/samples/burundi'

const meta = {
  title: 'Chrome/Country',
  component: ChromeCountry,
  args: { name: 'БУРУНДИ' },
} satisfies Meta<typeof ChromeCountry>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Sidebar: StoryObj<typeof ChromeSidebar> = {
  render: () => <ChromeSidebar directions={burundiSidebar.directions} />,
}
