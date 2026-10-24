import type { Meta, StoryObj } from '@storybook/react-vite'
import { MetricTile } from '../blocks/shared/MetricTile'

const meta = {
  title: 'Shared/MetricTile',
  component: MetricTile,
  args: {
    value: '20%',
    label: 'Доступ к э/э, % населения',
    rank: '50/54',
    year: '2024 г.',
  },
  decorators: [
    (Story) => (
      <div style={{ width: 160 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MetricTile>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const WithBenchmark: Story = {
  args: {
    value: '31',
    label: 'Младенческая смертность (на 1000 рождений)',
    year: '2024 г.',
    benchmark: '47',
    benchmarkLabel: 'среднее по Африке южнее Сахары в 2024 г.',
    rank: undefined,
  },
}
