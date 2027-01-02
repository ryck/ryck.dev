import { defineAppHotkeys } from "@tanstack/react-hotkeys"

export const appHotkeys = defineAppHotkeys({
  "search.open": {
    hotkey: "Mod+K",
    meta: { name: "Search", group: "General" },
  },
  "shortcuts.open": {
    hotkey: "?",
    meta: { name: "Keyboard shortcuts", group: "General" },
  },
  "nav.home": {
    hotkey: ["G", "H"],
    meta: { name: "Go home", group: "Navigation" },
  },
  "nav.projects": {
    hotkey: ["G", "P"],
    meta: { name: "Go to projects", group: "Navigation" },
  },
  "nav.resume": {
    hotkey: ["G", "R"],
    meta: { name: "Go to resume", group: "Navigation" },
  },
  "nav.blog": {
    hotkey: ["G", "B"],
    meta: { name: "Go to blog", group: "Navigation" },
  },
  "nav.stats": {
    hotkey: ["G", "S"],
    meta: { name: "Go to stats", group: "Navigation" },
  },
  "nav.icons": {
    hotkey: ["G", "I"],
    meta: { name: "Go to icons", group: "Navigation" },
  },
  "nav.uses": {
    hotkey: ["G", "U"],
    meta: { name: "Go to uses", group: "Navigation" },
  },
  "nav.now": {
    hotkey: ["G", "N"],
    meta: { name: "Go to now", group: "Navigation" },
  },
  "nav.top": {
    hotkey: ["G", "G"],
    meta: { name: "Scroll to top", group: "Navigation" },
  },
  // The pages under Stats: S, then the page's first letter
  "stats.games": {
    hotkey: ["S", "G"],
    meta: { name: "Games", group: "Stats" },
  },
  "stats.music": {
    hotkey: ["S", "M"],
    meta: { name: "Music", group: "Stats" },
  },
  "stats.flights": {
    hotkey: ["S", "F"],
    meta: { name: "Flights", group: "Stats" },
  },
  "stats.watch": {
    hotkey: ["S", "W"],
    meta: { name: "Watch", group: "Stats" },
  },
  "stats.books": {
    hotkey: ["S", "B"],
    meta: { name: "Books", group: "Stats" },
  },
  "stats.health": {
    hotkey: ["S", "H"],
    meta: { name: "Health", group: "Stats" },
  },
  "stats.car": {
    hotkey: ["S", "C"],
    meta: { name: "Car", group: "Stats" },
  },
  // Only while reading a post. Not the arrow keys: they're part of the Konami code
  "post.older": {
    hotkey: "J",
    meta: { name: "Older post", group: "Blog" },
  },
  "post.newer": {
    hotkey: "K",
    meta: { name: "Newer post", group: "Blog" },
  },
  "post.random": {
    hotkey: ["R", "P"],
    meta: { name: "Random post", group: "Blog" },
  },
  // Only on the resume page, and a secret: with no group, it's left out of
  // the shortcuts dialog
  "resume.flip": {
    hotkey: "Q",
    meta: { name: "Flip the QR code" },
  },
  "theme.cycle": {
    hotkey: ["T", "T"],
    meta: { name: "Toggle light and dark", group: "General" },
  },
  "contact.open": {
    hotkey: ["C", "C"],
    meta: { name: "Contact card", group: "General" },
  },
})

declare module "@tanstack/react-hotkeys" {
  interface Register {
    appHotkeys: typeof appHotkeys
  }
}
