import { useId, useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import {
  HotkeysProvider,
  useAppHotkeys,
  useFormatForDisplay,
  useHotkey,
} from "@tanstack/react-hotkeys"
import {
  ArrowUpIcon,
  CommandIcon,
  ExternalLinkIcon,
  FileTextIcon,
  SearchIcon,
  SunMoonIcon,
  ContactRoundIcon,
  KeyboardIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { ContactCardDialog } from "@/components/contact-card-dialog"
import { ShortcutsDialog } from "@/components/shortcuts-dialog"
import { socialIcons } from "@/components/social-icons"
import { scrollToTop, usePlatform } from "@/components/keyboard-shortcuts"
import { socialLinks } from "@/content/site"
import { pages, statsPages } from "@/lib/pages"
import { getPosts, postYear } from "@/lib/posts"
import { toggleTheme } from "@/lib/theme"

export function CommandMenu() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [contactOpen, setContactOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const scope = `command-menu-${useId()}`
  const navigate = useNavigate()
  const hotkeys = useAppHotkeys()
  const isMac = usePlatform() === "mac"

  useHotkey(hotkeys["search.open"], () => setOpen(true))
  useHotkey(hotkeys["contact.open"], () => setContactOpen(true))
  useHotkey(hotkeys["shortcuts.open"], () => setShortcutsOpen(true))

  function run(action: () => void) {
    setOpen(false)
    action()
  }

  return (
    <>
      <Button
        variant="outline"
        size="lg"
        aria-label="Search"
        onClick={() => setOpen(true)}
        // Hidden on small screens, where the header has no room for it
        className="max-md:hidden"
      >
        <SearchIcon data-icon="inline-start" />
        <KbdGroup>
          <Kbd>{isMac ? <CommandIcon aria-label="Command" /> : "Ctrl"}</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) setQuery("")
        }}
        title="Search"
        description="Jump to a page, find a post or run an action"
      >
        <HotkeysProvider scope={scope} exclusive>
          <Command>
            <CommandInput
              placeholder="Type a command or search…"
              value={query}
              onValueChange={setQuery}
            />
            <CommandList>
              <CommandEmpty>No results found.</CommandEmpty>
              <CommandGroup heading="Pages">
                {pages.map(({ to, label, icon: Icon, hotkey }) => {
                  const shortcut = hotkeys[hotkey].hotkey
                  return (
                    <CommandItem
                      key={to}
                      onSelect={() => run(() => navigate({ to }))}
                    >
                      <Icon />
                      {label}
                      {shortcut && <Keys hotkey={shortcut} />}
                    </CommandItem>
                  )
                })}
              </CommandGroup>
              <CommandSeparator />
              {/* Not in the header: only here, and linked from Stats */}
              <CommandGroup heading="Stats">
                {statsPages.map(({ to, label, icon: Icon, hotkey }) => {
                  const shortcut = hotkeys[hotkey].hotkey
                  return (
                    <CommandItem
                      key={to}
                      onSelect={() => run(() => navigate({ to }))}
                    >
                      <Icon />
                      {label}
                      {shortcut && <Keys hotkey={shortcut} />}
                    </CommandItem>
                  )
                })}
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup heading="Actions">
                <CommandItem onSelect={() => run(toggleTheme)}>
                  <SunMoonIcon />
                  Toggle theme
                  {hotkeys["theme.cycle"].hotkey && (
                    <Keys hotkey={hotkeys["theme.cycle"].hotkey} />
                  )}
                </CommandItem>
                <CommandItem onSelect={() => run(() => setContactOpen(true))}>
                  <ContactRoundIcon />
                  Contact card
                  {hotkeys["contact.open"].hotkey && (
                    <Keys hotkey={hotkeys["contact.open"].hotkey} />
                  )}
                </CommandItem>
                <CommandItem onSelect={() => run(scrollToTop)}>
                  <ArrowUpIcon />
                  Scroll to top
                  {hotkeys["nav.top"].hotkey && (
                    <Keys hotkey={hotkeys["nav.top"].hotkey} />
                  )}
                </CommandItem>
                <CommandItem onSelect={() => run(() => setShortcutsOpen(true))}>
                  <KeyboardIcon />
                  Keyboard shortcuts
                  {hotkeys["shortcuts.open"].hotkey && (
                    <Keys hotkey={hotkeys["shortcuts.open"].hotkey} />
                  )}
                </CommandItem>
              </CommandGroup>
              {/* Hundreds of posts, so they only appear once you start typing */}
              {query.trim().length >= 2 && (
                <CommandGroup heading="Posts">
                  {getPosts().map((post) => (
                    <CommandItem
                      key={post.slug}
                      value={`${post.title} ${post.slug}`}
                      keywords={post.categories}
                      onSelect={() =>
                        run(() =>
                          navigate({
                            to: "/blog/$slug",
                            params: { slug: post.slug },
                          })
                        )
                      }
                    >
                      <FileTextIcon />
                      <span lang={post.lang} className="truncate">
                        {post.title}
                      </span>
                      <CommandShortcut className="font-mono">
                        {postYear(post)}
                      </CommandShortcut>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              <CommandSeparator />
              <CommandGroup heading="Elsewhere">
                {socialLinks.map((link) => {
                  const { label } = link
                  const href = "short" in link ? link.short : link.href
                  const Icon = socialIcons[label]
                  return (
                    <CommandItem
                      key={href}
                      onSelect={() =>
                        run(() => window.open(href, "_blank", "noopener"))
                      }
                    >
                      <Icon />
                      {label}
                      <CommandShortcut>
                        <ExternalLinkIcon />
                      </CommandShortcut>
                    </CommandItem>
                  )
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </HotkeysProvider>
      </CommandDialog>
      <ContactCardDialog open={contactOpen} onOpenChange={setContactOpen} />
      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </>
  )
}

/**
 * A shortcut as keys, one box each, like the shortcuts dialog: the boxes keep
 * their width, so the keys line up down the list where plain text wouldn't.
 * A sequence's steps are formatted with a space between them ("G H").
 */
function Keys({
  hotkey,
}: {
  hotkey: Parameters<ReturnType<typeof useFormatForDisplay>>[0]
}) {
  const format = useFormatForDisplay()
  return (
    // In CommandShortcut, so the item hides its check mark for it
    <CommandShortcut className="tracking-normal">
      <KbdGroup>
        {format(hotkey)
          .split(" ")
          .map((key, index) => (
            <Kbd
              key={index}
              className="group-data-selected/command-item:bg-background group-data-selected/command-item:text-foreground"
            >
              {key}
            </Kbd>
          ))}
      </KbdGroup>
    </CommandShortcut>
  )
}
