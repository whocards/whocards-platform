import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query'
import {createFileRoute, redirect} from '@tanstack/react-router'
import {useState} from 'react'

import {Empty, ErrorText, Page, PageHeader, SectionTitle} from '~/components/page'
import {Badge} from '~/components/ui/badge'
import {Button} from '~/components/ui/button'
import {Card} from '~/components/ui/card'
import {Input, Label, Textarea} from '~/components/ui/field'
import {trpc} from '~/lib/trpc'
import {roleAtLeast} from '~/server/auth/permissions'

export const Route = createFileRoute('/_authed/admin/announcements')({
  beforeLoad: ({context}) => {
    if (!context.membership || !roleAtLeast(context.membership.role, 'admin')) {
      throw redirect({to: '/'})
    }
  },
  component: Announcements,
})

// datetime-local wants local wall time with no zone, e.g. 2026-12-01T09:30.
const toLocalInput = (date: Date) =>
  new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)

const empty = () => ({
  title: '',
  description: '',
  ctaLabel: '',
  url: '',
  utmCampaign: '',
  trackEvents: true,
  startsAt: toLocalInput(new Date()),
  endsAt: '',
})

const when = (date: string) =>
  new Date(date).toLocaleString(undefined, {dateStyle: 'medium', timeStyle: 'short'})

function Announcements() {
  const queryClient = useQueryClient()
  const list = useQuery({
    queryKey: ['announcements.list'],
    queryFn: () => trpc.announcements.list.query(),
    refetchInterval: 60_000,
  })
  const [form, setForm] = useState(empty)
  const field =
    (key: 'title' | 'description' | 'ctaLabel' | 'url' | 'utmCampaign' | 'startsAt' | 'endsAt') =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((current) => ({...current, [key]: event.target.value}))

  const refresh = () => queryClient.invalidateQueries({queryKey: ['announcements.list']})
  const create = useMutation({
    mutationFn: () =>
      trpc.announcements.create.mutate({
        ...form,
        startsAt: new Date(form.startsAt),
        endsAt: form.endsAt ? new Date(form.endsAt) : undefined,
      }),
    onSuccess: () => {
      setForm(empty())
      void refresh()
    },
  })
  const remove = useMutation({
    mutationFn: (id: number) => trpc.announcements.remove.mutate({id}),
    onSuccess: refresh,
  })

  // The fetch time, so labels move on with each refetch (focus, create, delete).
  const now = list.dataUpdatedAt

  return (
    <Page>
      <PageHeader
        title="Announcements"
        description="A banner on every whocards.cc page but Play, shown between its start and end. Someone who closes it doesn't see it again."
      />

      <Card className="mb-10">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            create.mutate()
          }}
          className="grid gap-4 sm:grid-cols-2"
        >
          <Label label="Title" className="sm:col-span-2">
            <Input
              required
              maxLength={80}
              value={form.title}
              onChange={field('title')}
              placeholder="WhoCards 1.1 is out"
            />
          </Label>
          <Label label="Description" className="sm:col-span-2">
            <Textarea
              required
              maxLength={200}
              rows={2}
              value={form.description}
              onChange={field('description')}
            />
          </Label>
          <Label label="Button label">
            <Input
              required
              maxLength={30}
              value={form.ctaLabel}
              onChange={field('ctaLabel')}
              placeholder="Get the app"
            />
          </Label>
          <Label label="Link" hint="A site path like /app, or an https:// link">
            <Input required value={form.url} onChange={field('url')} placeholder="/app" />
          </Label>
          <Label
            label="UTM campaign"
            hint="Adds utm_source=whocards.cc, utm_medium=banner and this campaign to the link. Empty for none."
          >
            <Input
              maxLength={60}
              value={form.utmCampaign}
              onChange={field('utmCampaign')}
              placeholder="app-1-1"
            />
          </Label>
          <label className="flex items-center gap-3 self-center text-sm font-semibold">
            <input
              type="checkbox"
              checked={form.trackEvents}
              onChange={(event) =>
                setForm((current) => ({...current, trackEvents: event.target.checked}))
              }
              className="size-5 accent-yellow-400"
            />
            Send PostHog events (shown, clicked, closed)
          </label>
          <Label label="Starts">
            <Input
              type="datetime-local"
              required
              value={form.startsAt}
              onChange={field('startsAt')}
            />
          </Label>
          <Label label="Ends" hint="Leave empty for two weeks after the start">
            <Input
              type="datetime-local"
              min={form.startsAt}
              value={form.endsAt}
              onChange={field('endsAt')}
            />
          </Label>
          <div className="sm:col-span-2">
            <Button type="submit" variant="primary" disabled={create.isPending}>
              Create announcement
            </Button>
          </div>
        </form>
        {create.isError ? <ErrorText className="mt-3">{create.error.message}</ErrorText> : null}
      </Card>

      <SectionTitle>Scheduled and past</SectionTitle>
      {list.isLoading ? <p className="text-gray-dark">Loading…</p> : null}
      {list.isError ? <ErrorText>{list.error.message}</ErrorText> : null}
      {remove.isError ? <ErrorText className="mb-3">{remove.error.message}</ErrorText> : null}
      {list.data?.length === 0 ? <Empty>No announcements yet.</Empty> : null}

      <ul className="flex flex-col gap-2">
        {list.data?.map((item) => {
          const start = new Date(item.startsAt).getTime()
          const end = new Date(item.endsAt).getTime()
          return (
            <li
              key={item.id}
              className="flex items-start gap-3 rounded-2xl border border-white/8 bg-white/[0.035] p-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{item.title}</p>
                  {now < start ? (
                    <Badge>Scheduled</Badge>
                  ) : now < end ? (
                    <Badge tone="live">Live</Badge>
                  ) : (
                    <Badge tone="muted">Ended</Badge>
                  )}
                </div>
                <p className="text-sm text-gray-lighter">{item.description}</p>
                <p className="mt-1 text-xs text-gray-dark">
                  {[
                    `${item.ctaLabel} → ${item.url}`,
                    item.utmCampaign ? `utm_campaign=${item.utmCampaign}` : null,
                    item.trackEvents ? 'PostHog on' : 'PostHog off',
                    `${when(item.startsAt)} – ${when(item.endsAt)}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <Button
                variant="danger"
                size="sm"
                disabled={remove.isPending}
                onClick={() => {
                  if (confirm(`Delete "${item.title}"?`)) remove.mutate(item.id)
                }}
              >
                Delete
              </Button>
            </li>
          )
        })}
      </ul>
    </Page>
  )
}
