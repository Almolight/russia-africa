import type { Meta, StoryObj } from '@storybook/react-vite'
import { GalleryPage } from '../pages/GalleryPage'

const meta = {
  title: 'Overview/Gallery',
  component: GalleryPage,
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof GalleryPage>

export default meta
type Story = StoryObj<typeof meta>

export const AllBlocks: Story = {}
