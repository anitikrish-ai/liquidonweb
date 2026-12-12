import { useState } from 'react';
import {
  AlertDialog,
  Button,
  Card,
  GlassButton,
  GlassToggleButton,
  Menu,
  Modal,
  NavigationBar,
  Notification,
  Popover,
  SearchField,
  SegmentedControl,
  Select,
  Sheet,
  Sidebar,
  Surface,
  Switch,
  Tabs,
  TextField,
  Toolbar,
} from '@lenso/ui';
import {
  Bell,
  ChevronDown,
  Command,
  Compass,
  Folder,
  Layers,
  MoreHorizontal,
  PanelRight,
  SlidersHorizontal,
  Sparkles,
  Star,
} from 'lucide-react';
import type { LiquidGlassConfig } from '../engine/types';
import { resolveIsDark, type LiquidGlassWasmExports } from '../engine/wasmBridge';
import { GlassSurface } from './GlassSurface';

interface LensoComponentShowcaseProps {
  core: LiquidGlassWasmExports;
  config: LiquidGlassConfig;
  systemPrefersDark: boolean;
}

type ShowcaseGroup = 'navigation' | 'actions' | 'inputs' | 'menus' | 'overlays';

const COMPONENT_CATALOG = [
  { name: 'Navigation Bar', group: 'navigation', lenso: 'NavigationBar' },
  { name: 'Sidebar', group: 'navigation', lenso: 'Sidebar' },
  { name: 'Cards', group: 'navigation', lenso: 'Card' },
  { name: 'Tabs', group: 'navigation', lenso: 'Tabs' },
  { name: 'Buttons', group: 'actions', lenso: 'Button & GlassButton' },
  { name: 'Toolbars', group: 'actions', lenso: 'Toolbar' },
  { name: 'Floating Controls', group: 'actions', lenso: 'Popover & GlassToggleButton' },
  { name: 'Inputs', group: 'inputs', lenso: 'TextField & Switch' },
  { name: 'Search', group: 'inputs', lenso: 'SearchField' },
  { name: 'Dropdowns', group: 'menus', lenso: 'Select' },
  { name: 'Menus', group: 'menus', lenso: 'Menu' },
  { name: 'Dialogs', group: 'overlays', lenso: 'AlertDialog' },
  { name: 'Modals', group: 'overlays', lenso: 'Modal' },
  { name: 'Notifications', group: 'overlays', lenso: 'Notification' },
  { name: 'Panels', group: 'overlays', lenso: 'Sheet & Surface' },
] as const;

export function LensoComponentShowcase({
  core,
  config,
  systemPrefersDark,
}: LensoComponentShowcaseProps) {
  const [activeGroup, setActiveGroup] = useState<ShowcaseGroup>('navigation');
  const [activeNavItem, setActiveNavItem] = useState<string>('glass-materials');
  const [favoritePinned, setFavoritePinned] = useState<boolean>(true);
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [profileName, setProfileName] = useState<string>('Apple HIG Daylight');
  const [autoAdapt, setAutoAdapt] = useState<boolean>(true);
  const [selectedMaterial, setSelectedMaterial] = useState<string>('regular');
  const [lastMenuAction, setLastMenuAction] = useState<string>('No menu action triggered yet');
  const [dialogStatus, setDialogStatus] = useState<string>('Ready');
  const [notificationCount, setNotificationCount] = useState<number>(2);

  const isDark = resolveIsDark(config.theme, systemPrefersDark);

  const filteredCatalog = COMPONENT_CATALOG.filter((item) =>
    item.name.toLowerCase().includes(searchFilter.trim().toLowerCase()) ||
    item.lenso.toLowerCase().includes(searchFilter.trim().toLowerCase())
  );

  return (
    <section
      id="components"
      aria-labelledby="components-heading"
      className="mx-auto max-w-6xl px-6 py-20 lg:py-24"
    >
      <div className="mb-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
            Imported @lenso/ui Components · 15 Surface Treatments · Pure CSS Glass
          </p>
          <h2
            id="components-heading"
            className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-4xl"
          >
            Interactive Lenso UI component gallery
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            Every control below is imported directly from{' '}
            <code className="font-mono text-sm text-sky-700 dark:text-sky-300">@lenso/ui</code>{' '}
            and paired with our component-specific Liquid Glass tokens while preserving native
            keyboard focus, ARIA roles, and dismissal behavior.
          </p>
        </div>

        <div className="mt-6 overflow-x-auto pb-1">
          <SegmentedControl
            size="sm"
            value={activeGroup}
            onValueChange={(val) => setActiveGroup((val as ShowcaseGroup) || 'navigation')}
            items={[
              { value: 'navigation', label: 'Navigation' },
              { value: 'actions', label: 'Buttons' },
              { value: 'inputs', label: 'Inputs' },
              { value: 'menus', label: 'Menus' },
              { value: 'overlays', label: 'Overlays' },
            ]}
          />
        </div>
      </div>

      {/* Live chromatic showcase backdrop so real backdrop-filter is visible behind every Lenso component */}
      <div
        className={`rounded-3xl border border-slate-200/80 p-6 sm:p-8 dark:border-white/10 ${
          isDark ? 'lg-preview-backdrop-dark' : 'lg-preview-backdrop-light'
        }`}
      >
        {activeGroup === 'navigation' && (
          <div className="space-y-6">
            {/* 1. NavigationBar */}
            <GlassSurface
              core={core}
              config={config}
              category="navigation"
              systemPrefersDark={systemPrefersDark}
              className="overflow-hidden px-2"
            >
              <NavigationBar
                title="Liquid Glass Workspace"
                large={false}
                level={3}
                trailing={
                  <GlassButton size="sm" onClick={() => setFavoritePinned((v) => !v)}>
                    <Star
                      className={`mr-1.5 h-3.5 w-3.5 ${favoritePinned ? 'fill-current text-sky-500' : ''}`}
                      aria-hidden="true"
                    />
                    {favoritePinned ? 'Pinned' : 'Pin'}
                  </GlassButton>
                }
              />
            </GlassSurface>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* 2. Sidebar */}
              <GlassSurface
                core={core}
                config={config}
                category="sidebar"
                systemPrefersDark={systemPrefersDark}
                className="lg:col-span-4 p-4"
              >
                <Sidebar aria-label="Showcase sidebar navigation">
                  <Sidebar.Header>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Sidebar Navigation
                    </span>
                  </Sidebar.Header>
                  <Sidebar.Content>
                    <Sidebar.Group>
                      <Sidebar.Label>Collections</Sidebar.Label>
                      {[
                        { id: 'glass-materials', label: 'Glass Materials', icon: Layers },
                        { id: 'tab-rules', label: 'Per-Site Rules', icon: Compass },
                        { id: 'presets', label: 'Saved Presets', icon: Folder },
                      ].map((entry) => {
                        const Icon = entry.icon;
                        const active = activeNavItem === entry.id;
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => setActiveNavItem(entry.id)}
                            className={`mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors ${
                              active
                                ? 'bg-sky-600/15 text-sky-800 dark:bg-sky-400/20 dark:text-sky-200'
                                : 'text-slate-700 hover:bg-white/40 dark:text-slate-200 dark:hover:bg-white/10'
                            }`}
                          >
                            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{entry.label}</span>
                          </button>
                        );
                      })}
                    </Sidebar.Group>
                  </Sidebar.Content>
                </Sidebar>
              </GlassSurface>

              {/* 3. Cards & 4. Tabs */}
              <div className="lg:col-span-8 flex flex-col gap-6">
                <GlassSurface
                  core={core}
                  config={config}
                  category="tabs"
                  systemPrefersDark={systemPrefersDark}
                  className="p-4"
                >
                  <Tabs defaultValue="material" glass>
                    <Tabs.ListContainer>
                      <Tabs.List aria-label="Glass specification tabs">
                        <Tabs.Tab value="material">Optical</Tabs.Tab>
                        <Tabs.Tab value="contrast">Contrast</Tabs.Tab>
                        <Tabs.Tab value="motion">Motion</Tabs.Tab>
                        <Tabs.Indicator />
                      </Tabs.List>
                    </Tabs.ListContainer>
                    <Tabs.Panel value="material">
                      <p className="pt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                        Active selection:{' '}
                        <strong className="font-semibold text-slate-900 dark:text-white">
                          {activeNavItem}
                        </strong>
                        . Uses layered translucent tints, specular top-edge linear gradients, and
                        adaptive backdrop saturation with zero SVG or Canvas filters.
                      </p>
                    </Tabs.Panel>
                    <Tabs.Panel value="contrast">
                      <p className="pt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                        WASM alpha math automatically increases background density on inputs,
                        modals, and menus so foreground text maintains clear WCAG AA legibility.
                      </p>
                    </Tabs.Panel>
                    <Tabs.Panel value="motion">
                      <p className="pt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                        Respects <code className="font-mono text-xs">prefers-reduced-motion</code>{' '}
                        and restricts animations strictly to compositor properties.
                      </p>
                    </Tabs.Panel>
                  </Tabs>
                </GlassSurface>

                <GlassSurface
                  core={core}
                  config={config}
                  category="card"
                  systemPrefersDark={systemPrefersDark}
                  className="p-1"
                >
                  <Card variant="transparent">
                    <Card.Header>
                      <Card.Title>Lenso Card with Liquid Glass Treatment</Card.Title>
                      <Card.Description>
                        Preserves Lenso UI semantic slots while inheriting live WASM blur, specular
                        border, and concentric radius tokens.
                      </Card.Description>
                    </Card.Header>
                    <Card.Footer>
                      <div className="flex flex-wrap items-center gap-3">
                        <Button
                          variant="prominent"
                          size="sm"
                          onClick={() => setActiveGroup('actions')}
                        >
                          Inspect Buttons & Toolbars
                        </Button>
                        <Button
                          variant="bordered"
                          size="sm"
                          onClick={() => setActiveGroup('overlays')}
                        >
                          Test Dialogs & Panels
                        </Button>
                      </div>
                    </Card.Footer>
                  </Card>
                </GlassSurface>
              </div>
            </div>
          </div>
        )}

        {activeGroup === 'actions' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Buttons */}
            <GlassSurface
              core={core}
              config={config}
              category="card"
              systemPrefersDark={systemPrefersDark}
              className="p-6 space-y-4"
            >
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Buttons & Glass Controls
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Lenso UI Button, GlassButton, and GlassToggleButton preserving native focus and
                  tactile feedback.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="prominent" onClick={() => setDialogStatus('Primary action clicked')}>
                  Prominent Action
                </Button>
                <Button variant="bordered" onClick={() => setDialogStatus('Bordered action clicked')}>
                  Bordered
                </Button>
                <Button variant="borderless" onClick={() => setDialogStatus('Borderless clicked')}>
                  Borderless
                </Button>
                <GlassButton onClick={() => setDialogStatus('GlassButton activated')}>
                  <Sparkles className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Glass Button
                </GlassButton>
                <GlassToggleButton
                  pressed={favoritePinned}
                  onPressedChange={setFavoritePinned}
                  aria-label="Toggle Glass Pin"
                >
                  <Star className="h-4 w-4" aria-hidden="true" />
                </GlassToggleButton>
              </div>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Action state: {dialogStatus} · Pin: {favoritePinned ? 'On' : 'Off'}
              </p>
            </GlassSurface>

            {/* Toolbars & Floating Controls */}
            <GlassSurface
              core={core}
              config={config}
              category="toolbar"
              systemPrefersDark={systemPrefersDark}
              className="p-6 space-y-5"
            >
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Toolbar & Floating Popover Control
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Attached Lenso Toolbar group paired with an anchored top-layer Popover.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Toolbar aria-label="Formatting glass toolbar">
                  <Toolbar.Group glass>
                    <Toolbar.Button onClick={() => setDialogStatus('Toolbar: Inspect DOM')}>
                      <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                    </Toolbar.Button>
                    <Toolbar.Separator />
                    <Toolbar.Button onClick={() => setDialogStatus('Toolbar: Quick Command')}>
                      <Command className="h-4 w-4" aria-hidden="true" />
                    </Toolbar.Button>
                  </Toolbar.Group>
                </Toolbar>

                <Popover>
                  <Popover.Trigger render={<GlassButton size="sm" />}>
                    Floating Inspector
                  </Popover.Trigger>
                  <Popover.Content sideOffset={8}>
                    <Popover.Title>Floating Control Layer</Popover.Title>
                    <Popover.Description>
                      Renders in the browser top layer using Lenso UI positioning and inherits the
                      active theme scope cleanly.
                    </Popover.Description>
                    <div className="mt-3">
                      <Popover.Close render={<Button size="sm" variant="bordered" />}>
                        Close
                      </Popover.Close>
                    </div>
                  </Popover.Content>
                </Popover>
              </div>
            </GlassSurface>
          </div>
        )}

        {activeGroup === 'inputs' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* TextField & Switch */}
            <GlassSurface
              core={core}
              config={config}
              category="input"
              systemPrefersDark={systemPrefersDark}
              className="p-6 space-y-4"
            >
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Inputs & Switches
              </h3>
              <TextField fullWidth>
                <TextField.Label>Preset Profile Name</TextField.Label>
                <TextField.Input
                  glass
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="Enter preset label"
                />
                <TextField.Description>
                  Saved per website in extension local storage.
                </TextField.Description>
              </TextField>

              <div className="flex items-center justify-between pt-2">
                <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                  Adaptive Theme Synchronization
                </span>
                <Switch
                  aria-label="Adaptive Theme Synchronization"
                  checked={autoAdapt}
                  onCheckedChange={setAutoAdapt}
                >
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                </Switch>
              </div>
            </GlassSurface>

            {/* SearchField filtering all 15 component families */}
            <GlassSurface
              core={core}
              config={config}
              category="search"
              systemPrefersDark={systemPrefersDark}
              className="p-6 space-y-4"
            >
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Search Field (Filters All 15 Glass Components)
              </h3>
              <SearchField fullWidth>
                <SearchField.Group>
                  <SearchField.SearchIcon />
                  <SearchField.Input
                    aria-label="Search supported Lenso UI components"
                    value={searchFilter}
                    onValueChange={setSearchFilter}
                    placeholder="Filter e.g. Modal, Sidebar, Menu..."
                  />
                  {searchFilter && <SearchField.ClearButton />}
                </SearchField.Group>
              </SearchField>

              <ul className="grid grid-cols-2 gap-2 text-xs">
                {filteredCatalog.slice(0, 8).map((item) => (
                  <li
                    key={item.name}
                    className="flex items-center justify-between rounded-lg bg-white/45 px-2.5 py-1.5 text-slate-800 dark:bg-white/10 dark:text-slate-100"
                  >
                    <span className="font-medium">{item.name}</span>
                    <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      {item.lenso.split(' ')[0]}
                    </span>
                  </li>
                ))}
              </ul>
            </GlassSurface>
          </div>
        )}

        {activeGroup === 'menus' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Select Dropdown */}
            <GlassSurface
              core={core}
              config={config}
              category="dropdown"
              systemPrefersDark={systemPrefersDark}
              className="p-6 space-y-4"
            >
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Dropdown Select
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Lenso Select dropdown with accessible listbox keyboard navigation.
                </p>
              </div>

              <Select
                value={selectedMaterial}
                onValueChange={(val) => {
                  if (typeof val === 'string') setSelectedMaterial(val);
                }}
                fullWidth
              >
                <Select.Label>Liquid Glass Material Density</Select.Label>
                <Select.Trigger>
                  <Select.Value placeholder="Choose material" />
                  <Select.Indicator>
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  </Select.Indicator>
                </Select.Trigger>
                <Select.Content>
                  <Select.List>
                    <Select.Item value="ultra-thin">
                      <Select.ItemText>Ultra-Thin Crystal</Select.ItemText>
                      <Select.ItemIndicator />
                    </Select.Item>
                    <Select.Item value="regular">
                      <Select.ItemText>Regular Liquid Glass</Select.ItemText>
                      <Select.ItemIndicator />
                    </Select.Item>
                    <Select.Item value="thick">
                      <Select.ItemText>Thick Frosted Panel</Select.ItemText>
                      <Select.ItemIndicator />
                    </Select.Item>
                  </Select.List>
                </Select.Content>
              </Select>
              <p className="text-xs font-mono text-slate-600 dark:text-slate-300">
                Selected density: {selectedMaterial}
              </p>
            </GlassSurface>

            {/* Menu */}
            <GlassSurface
              core={core}
              config={config}
              category="menu"
              systemPrefersDark={systemPrefersDark}
              className="p-6 space-y-4"
            >
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Contextual Glass Menu
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Lenso Menu surface opening in the top layer with full arrow-key support.
                </p>
              </div>

              <Menu>
                <Menu.Trigger render={<GlassButton />}>
                  <MoreHorizontal className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Open Surface Actions
                </Menu.Trigger>
                <Menu.Content sideOffset={6}>
                  <Menu.Item onClick={() => setLastMenuAction('Applied preset to current tab')}>
                    Apply Preset to Current Tab
                  </Menu.Item>
                  <Menu.Item onClick={() => setLastMenuAction('Copied CSS tokens to clipboard')}>
                    Copy Computed CSS Variables
                  </Menu.Item>
                  <Menu.Separator />
                  <Menu.Item onClick={() => setLastMenuAction('Restored page defaults')}>
                    Restore Original Appearance
                  </Menu.Item>
                </Menu.Content>
              </Menu>

              <p className="text-xs font-mono text-slate-600 dark:text-slate-300">
                {lastMenuAction}
              </p>
            </GlassSurface>
          </div>
        )}

        {activeGroup === 'overlays' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Dialogs, Modals, Panels */}
            <GlassSurface
              core={core}
              config={config}
              category="panel"
              systemPrefersDark={systemPrefersDark}
              className="p-6 space-y-4"
            >
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Dialogs, Modals & Slide-Over Panels
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Interactive Lenso Modal, AlertDialog, and Sheet components over live Liquid Glass.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Modal */}
                <Modal>
                  <Modal.Trigger render={<Button variant="prominent" size="sm" />}>
                    Open Glass Modal
                  </Modal.Trigger>
                  <Modal.Backdrop variant="blur" />
                  <Modal.Content size="sm">
                    <Modal.Header>
                      <Modal.Title>Liquid Glass Surface Inspector</Modal.Title>
                      <Modal.Description>
                        Modals receive 1.25x optical blur and elevated translucency from the WASM
                        engine so background content stays softly diffused without competing with
                        modal actions.
                      </Modal.Description>
                    </Modal.Header>
                    <Modal.Footer>
                      <Modal.Close render={<Button variant="bordered" size="sm" />}>
                        Close Inspector
                      </Modal.Close>
                    </Modal.Footer>
                  </Modal.Content>
                </Modal>

                {/* AlertDialog */}
                <AlertDialog>
                  <AlertDialog.Trigger render={<Button variant="bordered" size="sm" />}>
                    Restore Dialog
                  </AlertDialog.Trigger>
                  <AlertDialog.Backdrop />
                  <AlertDialog.Content>
                    <AlertDialog.Header>
                      <AlertDialog.Title>Restore Original Appearance?</AlertDialog.Title>
                      <AlertDialog.Description>
                        Removes injected data-lg-surface attributes and dynamic CSS rules from all
                        open tabs without reloading pages.
                      </AlertDialog.Description>
                    </AlertDialog.Header>
                    <AlertDialog.Footer>
                      <AlertDialog.Close render={<Button variant="bordered" size="sm" />}>
                        Cancel
                      </AlertDialog.Close>
                      <AlertDialog.Close
                        render={
                          <Button
                            variant="prominent"
                            size="sm"
                            onClick={() => setDialogStatus('Confirmed restoration dialog')}
                          />
                        }
                      >
                        Restore Now
                      </AlertDialog.Close>
                    </AlertDialog.Footer>
                  </AlertDialog.Content>
                </AlertDialog>

                {/* Sheet Panel */}
                <Sheet>
                  <Sheet.Trigger render={<GlassButton size="sm" />}>
                    <PanelRight className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    Open Glass Panel
                  </Sheet.Trigger>
                  <Sheet.Backdrop />
                  <Sheet.Content>
                    <Sheet.Handle />
                    <Sheet.Header>
                      <Sheet.Title>Per-Site Configuration Panel</Sheet.Title>
                      <Sheet.Description>
                        Manage excluded domains, low-power GPU caps, and custom tint overrides.
                      </Sheet.Description>
                    </Sheet.Header>
                    <Sheet.Body>
                      <Surface variant="secondary">
                        <p className="p-4 text-sm text-slate-700 dark:text-slate-200">
                          Every Lenso Sheet and Surface inherits the active ThemeScope cleanly.
                        </p>
                      </Surface>
                    </Sheet.Body>
                    <Sheet.Footer>
                      <Sheet.Close render={<Button variant="prominent" size="sm" />}>
                        Done
                      </Sheet.Close>
                    </Sheet.Footer>
                  </Sheet.Content>
                </Sheet>
              </div>
              <p className="text-xs font-mono text-slate-600 dark:text-slate-300">
                Overlay status: {dialogStatus}
              </p>
            </GlassSurface>

            {/* Notifications */}
            <GlassSurface
              core={core}
              config={config}
              category="notification"
              systemPrefersDark={systemPrefersDark}
              className="p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Glass Notifications
                </h3>
                <Button
                  size="sm"
                  variant="borderless"
                  onClick={() => setNotificationCount((c) => c + 1)}
                >
                  Trigger Update ({notificationCount})
                </Button>
              </div>

              <Notification
                defaultOpen
                stackCount={(Math.min(3, Math.max(1, notificationCount)) as 1 | 2 | 3)}
              >
                <Notification.Header>
                  <Notification.Trigger>
                    <Notification.Icon>
                      <Bell className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                    </Notification.Icon>
                    <Notification.Content>
                      <Notification.Title>All Eligible Tabs Updated</Notification.Title>
                      <Notification.Description>
                        Applied Liquid Glass to {notificationCount} open tabs via WebAssembly core.
                      </Notification.Description>
                    </Notification.Content>
                    <Notification.Time>Just now</Notification.Time>
                  </Notification.Trigger>
                </Notification.Header>
                <Notification.Panel>
                  <Notification.Body>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      Restricted internal browser pages remain untouched, and clicking Restore
                      Original reverses every attribute instantaneously.
                    </p>
                  </Notification.Body>
                </Notification.Panel>
              </Notification>
            </GlassSurface>
          </div>
        )}
      </div>

      {/* Quiet inline coverage index (no pill clouds!) */}
      <p className="mt-5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        All 15 covered surface treatments:{' '}
        {COMPONENT_CATALOG.map((c) => c.name).join(' · ')}.
      </p>
    </section>
  );
}
