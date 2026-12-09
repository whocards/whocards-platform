import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query'
import {createFileRoute, redirect} from '@tanstack/react-router'
import {useState} from 'react'

import {ErrorText, Page, PageHeader} from '~/components/page'
import {Badge} from '~/components/ui/badge'
import {Button} from '~/components/ui/button'
import {Card} from '~/components/ui/card'
import {Input, Label} from '~/components/ui/field'
import {trpc} from '~/lib/trpc'
import {roleAtLeast} from '~/server/auth/permissions'

export const Route = createFileRoute('/_authed/admin/site-settings')({
  beforeLoad: ({context}) => {
    if (!context.membership || !roleAtLeast(context.membership.role, 'admin')) {
      throw redirect({to: '/'})
    }
  },
  component: SiteSettings,
})

type Setting = Awaited<ReturnType<typeof trpc.siteSettings.list.query>>[number]
type Leaf = boolean | number | string

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

// Settings are nested objects of leaves; `path` is a dotted key from the registry's `fields`.
const at = (value: unknown, path: string) =>
  path.split('.').reduce<unknown>((node, key) => (isRecord(node) ? node[key] : undefined), value)

const withLeaf = (value: unknown, path: string, leaf: Leaf): unknown => {
  const [key = '', ...rest] = path.split('.')
  const node = isRecord(value) ? value : {}
  return {...node, [key]: rest.length ? withLeaf(node[key], rest.join('.'), leaf) : leaf}
}

const when = (date: string) =>
  new Date(date).toLocaleString(undefined, {dateStyle: 'medium', timeStyle: 'short'})

function SiteSettings() {
  const list = useQuery({
    queryKey: ['siteSettings.list'],
    queryFn: () => trpc.siteSettings.list.query(),
  })

  return (
    <Page>
      <PageHeader
        title="Site settings"
        description="Switches and numbers on whocards.cc that change without a deploy. The site picks up a change within a minute."
      />
      {list.isLoading ? <p className="text-gray-dark">Loading…</p> : null}
      {list.isError ? <ErrorText>{list.error.message}</ErrorText> : null}
      <div className="flex flex-col gap-6">
        {list.data?.map((setting) => (
          // Keyed by save time, so the form starts again from what was saved.
          <SettingForm key={`${setting.key}-${setting.updatedAt ?? 'default'}`} setting={setting} />
        ))}
      </div>
    </Page>
  )
}

function SettingForm({setting}: {setting: Setting}) {
  const queryClient = useQueryClient()
  const [draft, setDraft] = useState<unknown>(setting.value ?? setting.default)
  const refresh = () => queryClient.invalidateQueries({queryKey: ['siteSettings.list']})
  const save = useMutation({
    mutationFn: () => trpc.siteSettings.set.mutate({key: setting.key, value: draft}),
    onSuccess: refresh,
  })
  const reset = useMutation({
    mutationFn: () => trpc.siteSettings.reset.mutate({key: setting.key}),
    onSuccess: refresh,
  })
  const error = save.error ?? reset.error

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h2 className="font-title text-2xl font-bold tracking-wide">{setting.label}</h2>
        {setting.value === null ? <Badge tone="muted">Default</Badge> : <Badge>Changed</Badge>}
      </div>
      <p className="mb-5 text-sm text-gray-lighter">{setting.description}</p>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          save.mutate()
        }}
        className="grid gap-4 sm:grid-cols-2"
      >
        {Object.entries(setting.fields).map(([path, label]) => {
          const value = at(draft, path)
          const fallback = at(setting.default, path)
          if (typeof value === 'boolean') {
            return (
              <label
                key={path}
                className="flex items-center gap-3 self-center text-sm font-semibold"
              >
                <input
                  type="checkbox"
                  checked={value}
                  onChange={(event) => setDraft(withLeaf(draft, path, event.target.checked))}
                  className="size-5 accent-yellow-400"
                />
                {label}
                <span className="font-normal text-gray-dark">
                  (default {fallback ? 'on' : 'off'})
                </span>
              </label>
            )
          }
          const isNumber = typeof value === 'number'
          return (
            <Label key={path} label={label} hint={`Default: ${String(fallback)}`}>
              <Input
                required
                type={isNumber ? 'number' : 'text'}
                min={isNumber ? 1 : undefined}
                step={isNumber ? 1 : undefined}
                value={isNumber ? (Number.isNaN(value) ? '' : value) : String(value)}
                onChange={(event) =>
                  setDraft(
                    withLeaf(
                      draft,
                      path,
                      isNumber ? event.target.valueAsNumber : event.target.value
                    )
                  )
                }
              />
            </Label>
          )
        })}
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <Button type="submit" variant="primary" disabled={save.isPending}>
            Save
          </Button>
          <Button
            type="button"
            disabled={setting.updatedAt === null || reset.isPending}
            onClick={() => {
              if (confirm(`Reset "${setting.label}" to its default?`)) reset.mutate()
            }}
          >
            Reset to default
          </Button>
          {setting.updatedAt ? (
            <span className="text-xs text-gray-dark">
              Saved {when(setting.updatedAt)} by {setting.updatedBy}
            </span>
          ) : null}
        </div>
      </form>
      {error ? <ErrorText className="mt-3">{error.message}</ErrorText> : null}
    </Card>
  )
}
