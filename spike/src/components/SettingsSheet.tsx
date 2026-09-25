// Settings: rest timer and account. Progress has no settings.
import { ActionRow, Row, Sheet } from '../ui'
import { notInSpike } from '../toast'

type Props = { open: boolean; onOpenChange: (open: boolean) => void }

const Label = ({ children }: { children: string }) => (
  <div className="px-1 text-[13px] font-semibold uppercase tracking-wide text-muted">{children}</div>
)

export const SettingsSheet = ({ open, onOpenChange }: Props) => (
  <Sheet open={open} onOpenChange={onOpenChange} title="Settings">
    <Label>Rest timer</Label>
    <div className="divide-y divide-line overflow-hidden rounded-2xl bg-card-2">
      <Row title="Default rest time" right={<span className="text-muted">1:30</span>} onClick={() => notInSpike('Rest time')} />
      <Row title="Alert" right={<span className="text-muted">Vibrate + notification</span>} onClick={() => notInSpike('Rest alert')} />
    </div>
    <p className="-mt-2 px-1 text-[13px] text-muted">Each exercise can override the rest time in its Edit sheet.</p>
    <Label>Account</Label>
    <div className="divide-y divide-line overflow-hidden rounded-2xl bg-card-2">
      <Row title="Units" right={<span className="text-muted">kg</span>} />
      <Row title="Signed in with Google" />
      <ActionRow tone="move" label="Sign out" onClick={() => notInSpike('Sign out')} />
    </div>
  </Sheet>
)
