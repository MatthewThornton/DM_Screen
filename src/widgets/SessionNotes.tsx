import { Card, Group, List, Tabs, Text, Textarea, Title } from '@mantine/core'
import { IconNotebook } from '@tabler/icons-react'

export function SessionNotes() {
  return (
    <Card h="100%">
      <Title order={4} className="section-title" mb="sm">
        <Group gap={6}>
          <IconNotebook size={18} /> Session Notes
        </Group>
      </Title>
      <Tabs defaultValue="notes" color="gold">
        <Tabs.List>
          <Tabs.Tab value="notes">Notes</Tabs.Tab>
          <Tabs.Tab value="npcs">NPCs</Tabs.Tab>
          <Tabs.Tab value="loot">Loot</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="notes" pt="sm">
          <Textarea
            autosize
            minRows={5}
            placeholder="The party arrives at the sunken chapel…"
            defaultValue={'Party reached the Blackwater Fen.\nGrimm owes the ferryman 5 gp.\nCult symbol found on the altar — follow up next session.'}
          />
        </Tabs.Panel>
        <Tabs.Panel value="npcs" pt="sm">
          <List size="sm" spacing={4}>
            <List.Item>
              <Text span fw={700}>Old Maren</Text> — ferryman, knows the fen paths
            </List.Item>
            <List.Item>
              <Text span fw={700}>Sister Ilse</Text> — chapel keeper, secretly a cultist
            </List.Item>
          </List>
        </Tabs.Panel>
        <Tabs.Panel value="loot" pt="sm">
          <List size="sm" spacing={4}>
            <List.Item>120 gp, 40 sp</List.Item>
            <List.Item>Tarnished silver amulet (unidentified)</List.Item>
            <List.Item>Potion of healing ×2</List.Item>
          </List>
        </Tabs.Panel>
      </Tabs>
    </Card>
  )
}
