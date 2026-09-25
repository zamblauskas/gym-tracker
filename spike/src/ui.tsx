// Small UI kit in Apple Fitness style.
//
// Visual language. Each kind of thing has ONE look on every page:
// | Thing                  | Look                                   | Component      |
// |------------------------|----------------------------------------|----------------|
// | Gym                    | MapPin icon, cyan                      | GymTag         |
// | All gyms (free weights)| Dumbbell icon, cyan (also a "where")   | AllGymsTag     |
// | Program                | Layers icon, grey                      | ProgramTag     |
// | Routine                | ListChecks icon, grey                  | RoutineTag     |
// | Variation              | grey outlined pill                     | VariationPill  |
// | Muscle group           | section header, or grey eyebrow text   | -              |
// | Performance (kg, reps) | green numbers                          | LastTime       |
// | Action (buttons, links)| green                                  | -              |
// | Destructive            | pink, last row of an Edit sheet        | ActionRow move |
import { useState, type ReactNode } from 'react'
import { Drawer } from 'vaul'
import { ChevronLeft, ChevronRight, Dumbbell, Layers, ListChecks, MapPin, Plus, Search, StickyNote } from 'lucide-react'
import { useNav } from './nav'

export const Screen = ({ children, right }: { children: ReactNode; right?: ReactNode }) => (
  <div className="min-h-full pb-44">
    <NavBar right={right} />
    <div className="flex flex-col gap-6 px-4">{children}</div>
  </div>
)

const NavBar = ({ right }: { right?: ReactNode }) => {
  const { pop, backLabel } = useNav()
  return (
    <div className="sticky top-0 z-10 flex h-11 items-center justify-between bg-canvas/80 px-2 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      {backLabel ? (
        <button onClick={pop} className="flex items-center text-[17px] text-accent">
          <ChevronLeft size={26} strokeWidth={2.5} />
          {backLabel}
        </button>
      ) : (
        <span />
      )}
      <div className="pr-2 text-[17px] text-accent">{right}</div>
    </div>
  )
}

export const LargeTitle = ({ title, subtitle }: { title: ReactNode; subtitle?: ReactNode }) => (
  <header className="flex flex-col gap-0.5">
    {subtitle && <div className="text-[13px] font-semibold uppercase tracking-wide text-muted">{subtitle}</div>}
    <h1 className="text-[34px] font-bold leading-tight tracking-tight">{title}</h1>
  </header>
)

type GroupProps = { header?: ReactNode; footer?: ReactNode; children: ReactNode }

export const Group = ({ header, footer, children }: GroupProps) => (
  <section className="flex flex-col gap-2">
    {header && <h2 className="min-w-0 truncate px-1 text-[22px] font-bold tracking-tight">{header}</h2>}
    <div className="divide-y divide-line overflow-hidden rounded-2xl bg-card">{children}</div>
    {footer && <p className="px-4 text-[13px] text-muted">{footer}</p>}
  </section>
)

type RowProps = { title: ReactNode; subtitle?: ReactNode; right?: ReactNode; onClick?: () => void; leading?: ReactNode }

export const Row = ({ title, subtitle, right, onClick, leading }: RowProps) => {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag onClick={onClick} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-card-2">
      {leading}
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[17px]">{title}</span>
        {subtitle && <span className="truncate text-[15px] text-muted">{subtitle}</span>}
      </div>
      {right && <div className="shrink-0 text-right">{right}</div>}
      {onClick && <ChevronRight size={18} className="shrink-0 text-muted/60" />}
    </Tag>
  )
}

export const ActionRow = ({ label, onClick, tone = 'accent' }: { label: string; onClick: () => void; tone?: 'accent' | 'move' }) => (
  <button onClick={onClick} className={`w-full px-4 py-3 text-left text-[17px] active:bg-card-2 ${tone === 'accent' ? 'text-accent' : 'text-move'}`}>
    {label}
  </button>
)

export const PrimaryButton = ({ children, onClick, disabled }: { children: ReactNode; onClick?: () => void; disabled?: boolean }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className="w-full rounded-full bg-accent py-3.5 text-[17px] font-semibold text-black active:opacity-80 disabled:opacity-30"
  >
    {children}
  </button>
)

type SheetProps = { open: boolean; onOpenChange: (open: boolean) => void; title: string; children: ReactNode }

export const Sheet = ({ open, onOpenChange, title, children }: SheetProps) => (
  <Drawer.Root open={open} onOpenChange={onOpenChange}>
    <Drawer.Portal>
      <Drawer.Overlay className="fixed inset-0 z-40 bg-black/60" />
      <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92vh] max-w-[480px] flex-col rounded-t-3xl bg-card outline-none">
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-line" />
        <Drawer.Title className="px-5 pb-2 pt-4 text-[20px] font-bold">{title}</Drawer.Title>
        <Drawer.Description className="sr-only">{title}</Drawer.Description>
        <div className="flex flex-col gap-4 overflow-y-auto px-5 pb-[max(24px,env(safe-area-inset-bottom))]">{children}</div>
      </Drawer.Content>
    </Drawer.Portal>
  </Drawer.Root>
)

export const TextField = (props: React.InputHTMLAttributes<HTMLInputElement>) => (
  <input
    {...props}
    className="w-full rounded-xl bg-card-2 px-4 py-3 text-[17px] text-label placeholder:text-muted focus:outline-2 focus:outline-accent"
  />
)

export const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button
    onClick={onClick}
    className={`rounded-full px-3.5 py-1.5 text-[15px] ${on ? 'bg-accent font-semibold text-black' : 'bg-card-2 text-label'}`}
  >
    {children}
  </button>
)

export const Toggle = ({ on, onChange, label, hint }: { on: boolean; onChange: (on: boolean) => void; label: string; hint?: string }) => (
  <button onClick={() => onChange(!on)} className="flex w-full items-center gap-3 text-left">
    <div className="flex flex-1 flex-col">
      <span className="text-[17px]">{label}</span>
      {hint && <span className="text-[13px] text-muted">{hint}</span>}
    </div>
    <span className={`relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors ${on ? 'bg-accent' : 'bg-card-2'}`}>
      <span className={`absolute top-0.5 h-[27px] w-[27px] rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
    </span>
  </button>
)

export const Segmented = <T extends string>({ options, value, onChange }: { options: readonly T[]; value: T; onChange: (v: T) => void }) => (
  <div className="flex rounded-[10px] bg-card p-0.5">
    {options.map((o) => (
      <button key={o} onClick={() => onChange(o)} className={`flex-1 rounded-lg py-1.5 text-[13px] font-semibold ${o === value ? 'bg-card-2 text-label shadow' : 'text-muted'}`}>
        {o}
      </button>
    ))}
  </div>
)

export const SearchField = ({ value, onChange, placeholder = 'Search' }: { value: string; onChange: (v: string) => void; placeholder?: string }) => (
  <div className="relative">
    <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-[10px] bg-card py-2 pl-9 pr-3 text-[17px] text-label placeholder:text-muted focus:outline-none"
    />
  </div>
)

/** Native select. On iOS it opens the system picker. */
export const SelectField = ({ value, onChange, children }: { value: string; onChange: (v: string) => void; children: ReactNode }) => (
  <select
    value={value}
    onChange={(e) => onChange(e.target.value)}
    className="w-full appearance-none rounded-xl bg-card-2 px-4 py-3 text-[17px] text-label focus:outline-2 focus:outline-accent"
  >
    {children}
  </select>
)

type PromptProps = { open: boolean; onOpenChange: (open: boolean) => void; title: string; placeholder: string; initial?: string; hint?: string; onSubmit: (value: string) => void }

/** One text field + Save. Replaces the iOS alert with a text field. */
export const PromptSheet = ({ open, onOpenChange, title, placeholder, initial = '', hint, onSubmit }: PromptProps) => (
  <Sheet open={open} onOpenChange={onOpenChange} title={title}>
    {open && <PromptBody placeholder={placeholder} initial={initial} hint={hint} onSubmit={onSubmit} />}
  </Sheet>
)

const PromptBody = ({ placeholder, initial, hint, onSubmit }: Pick<PromptProps, 'placeholder' | 'hint' | 'onSubmit'> & { initial: string }) => {
  const [value, setValue] = useState(initial)
  return (
    <>
      <TextField autoFocus placeholder={placeholder} value={value} onChange={(e) => setValue(e.target.value)} />
      {hint && <p className="text-[13px] text-muted">{hint}</p>}
      <PrimaryButton disabled={!value.trim()} onClick={() => onSubmit(value.trim())}>Save</PrimaryButton>
    </>
  )
}

/** Variation tag. Neutral grey outline: quiet, but clearly a tag. Colour stays for gyms and weights. */
export const VariationPill = ({ name }: { name: string }) => (
  <span className="inline-flex w-fit items-center rounded-full border border-muted/50 px-2 py-px text-[12px] font-medium leading-4 text-muted">{name}</span>
)

/** Equipment name with an optional variation tag under it. */
export const EquipmentTitle = ({ name, tag }: { name: ReactNode; tag?: string }) => (
  <span className="flex flex-col items-start gap-1">
    <span>{name}</span>
    {tag && <VariationPill name={tag} />}
  </span>
)

/** One line: equipment name, then the variation tag. For list subtitles. */
export const EquipmentLine = ({ name, tag }: { name: ReactNode; tag?: string }) => (
  <span className="flex items-center gap-2">
    <span className="truncate">{name}</span>
    {tag && <VariationPill name={tag} />}
  </span>
)

type NavActionsProps = {
  /** "Edit": on a collection page = edit mode; on a detail page = edit sheet for this item. */
  onEdit?: () => void
  /** Edit mode is on: the button reads "Done" and "+" is hidden. */
  editing?: boolean
  /** "+": add to what this page shows. The sheet pre-fills context. */
  onAdd?: () => void
  addLabel?: string
}

/** Standard iOS nav bar buttons, always in this order: Edit, then +. */
export const NavActions = ({ onEdit, editing = false, onAdd, addLabel = 'Add' }: NavActionsProps) => (
  <span className="flex items-center gap-5">
    {onEdit && <button onClick={onEdit} className={editing ? 'font-semibold' : ''}>{editing ? 'Done' : 'Edit'}</button>}
    {onAdd && !editing && <button onClick={onAdd} aria-label={addLabel}><Plus size={26} /></button>}
  </span>
)

/** Icon + text, inline. The icon scales with the text. */
const IconText = ({ icon, iconClass, children }: { icon: typeof MapPin; iconClass: string; children: ReactNode }) => {
  const Icon = icon
  return (
    <span className="inline-flex min-w-0 items-center gap-[0.3em]">
      <Icon className={`h-[0.85em] w-[0.85em] shrink-0 ${iconClass}`} strokeWidth={2.4} />
      <span className="truncate">{children}</span>
    </span>
  )
}

export const GymTag = ({ name }: { name: ReactNode }) => <IconText icon={MapPin} iconClass="text-stand">{name}</IconText>

export const AllGymsTag = ({ label = 'All gyms' }: { label?: ReactNode }) => <IconText icon={Dumbbell} iconClass="text-stand">{label}</IconText>

export const ProgramTag = ({ name }: { name: ReactNode }) => <IconText icon={Layers} iconClass="text-muted">{name}</IconText>

export const RoutineTag = ({ name }: { name: ReactNode }) => <IconText icon={ListChecks} iconClass="text-muted">{name}</IconText>

/** "a · b · c" for inline parts that may be elements. */
export const Dotted = ({ parts }: { parts: ReactNode[] }) => (
  <span className="inline-flex min-w-0 flex-wrap items-center gap-x-1.5">
    {parts.filter(Boolean).map((p, i) => <span key={i} className="inline-flex items-center gap-x-1.5">{i > 0 && <span aria-hidden>·</span>}{p}</span>)}
  </span>
)

/** A workout note ("Try 30 kg, 15 reps"). Same look on every page. */
export const WorkoutNote = ({ text }: { text: string }) => (
  <span className="flex items-start gap-2 rounded-xl bg-card-2/60 px-3 py-2 text-[15px] italic text-label">
    <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-muted" strokeWidth={2.2} />
    <span>{text}</span>
  </span>
)
