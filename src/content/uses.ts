export type Tool = {
  name: string
  description: string
  url: string
  /** How many, shown as a badge when there's more than one */
  count?: number
}

export type ToolGroup = {
  label: string
  /** Shown as the section's shell prompt */
  command: string
  /** A link at the top right of the section */
  aside?: { label: string; url: string }
  tools: Array<Tool>
}

/** Rick's hardware, homelab, smart home and network, and the software he uses often and recently. */
export const toolGroups: Array<ToolGroup> = [
  {
    label: "Hardware",
    command: "system_profiler SPHardwareDataType",
    tools: [
      {
        name: "Mac mini",
        description: "Apple M4, 16 GB of memory",
        url: "https://www.apple.com/mac-mini/",
      },
      {
        name: "ASUS ProArt PA27JCV",
        description: "27-inch 5K display",
        url: "https://www.asus.com/displays-desktops/monitors/proart/proart-display-5k-pa27jcv/",
      },
      {
        name: "Bose QuietComfort Headphones",
        description: "Noise-cancelling headphones",
        url: "https://www.bose.co.uk/QC-HEADPHONEARN.html",
      },
      {
        name: "Magic Keyboard",
        description: "Keyboard with Touch ID",
        url: "https://www.apple.com/shop/mac/accessories/mice-keyboards",
      },
      {
        name: "Sanyun SW208",
        description: "Desk speakers, over USB",
        url: "https://thesanyun.com/sanyun-sw208-speaker/",
      },
      {
        name: "MX Master 3S",
        description: "Mouse",
        url: "https://www.logitech.com/en-gb/shop/p/mx-master-3s",
      },
      {
        name: "immurok IK-1",
        description: "Wireless fingerprint key",
        url: "https://immurok.com",
      },
      {
        name: "Anker PowerConf C200",
        description: "Webcam and microphone",
        url: "https://us.ankerwork.com/collections/webcam",
      },
      {
        name: "Kensington Thunderbolt 4 dock",
        description: "One cable for USB devices and Ethernet",
        url: "https://www.kensington.com/p/products/connectivity/laptop-docks-usb-accessories/",
      },
      {
        name: "iPhone 16 Pro",
        description: "256 GB, in Black Titanium",
        url: "https://support.apple.com/en-gb/121031",
      },
      {
        name: "MacBook Pro",
        description: "13-inch, Apple M1",
        url: "https://support.apple.com/en-gb/111893",
      },
      {
        name: "iPad Pro",
        description: "Apple M4, 256 GB",
        url: "https://support.apple.com/en-gb/119892",
      },
      {
        name: "Apple Watch Series 9",
        description: "GPS",
        url: "https://support.apple.com/en-gb/111833",
      },
      {
        name: "Kindle Paperwhite",
        description: "First generation, still going",
        url: "https://en.wikipedia.org/wiki/Kindle_Paperwhite",
      },
    ],
  },
  {
    label: "Apps",
    command: "ls /Applications",
    tools: [
      {
        name: "Google Chrome",
        description: "Browser",
        url: "https://www.google.com/chrome/",
      },
      {
        name: "Ghostty",
        description: "Terminal",
        url: "https://ghostty.org",
      },
      {
        name: "Rex",
        description: "Terminal multiplexer",
        url: "https://www.superlogical.com/rex/docs",
      },
      {
        name: "Visual Studio Code",
        description: "Code editor",
        url: "https://code.visualstudio.com",
      },
      {
        name: "1Password",
        description: "Passwords and passkeys",
        url: "https://1password.com",
      },
      {
        name: "Dropbox",
        description: "Files, synced between machines",
        url: "https://www.dropbox.com",
      },
      {
        name: "Plex",
        description: "Films and series",
        url: "https://www.plex.tv",
      },
      {
        name: "WhatsApp",
        description: "Messages",
        url: "https://www.whatsapp.com",
      },
      {
        name: "Telegram",
        description: "More messages",
        url: "https://telegram.org",
      },
      {
        name: "Bear",
        description: "Notes in Markdown",
        url: "https://bear.app",
      },
    ],
  },
  {
    label: "Utilities",
    command: "ls /Applications/Utilities",
    tools: [
      {
        name: "Tinycast",
        description: "App launcher",
        url: "https://tinycast.dev",
      },
      {
        name: "Rectangle",
        description: "Window snapping with keyboard shortcuts",
        url: "https://rectangleapp.com",
      },
      {
        name: "BetterDisplay",
        description: "Sharper scaling and brightness for the display",
        url: "https://github.com/waydabber/BetterDisplay",
      },
      {
        name: "Tailscale",
        description: "Private network between my devices, from anywhere",
        url: "https://tailscale.com",
      },
      {
        name: "Handy",
        description: "Speech to text",
        url: "https://handy.computer",
      },
      {
        name: "The Unarchiver",
        description: "Opens any archive format",
        url: "https://theunarchiver.com",
      },
    ],
  },
  {
    label: "Development",
    command: "history | sort | uniq -c | sort -rn",
    tools: [
      {
        name: "pnpm",
        description: "Package manager, and my most typed command",
        url: "https://pnpm.io",
      },
      {
        name: "Git",
        description: "Version control, with delta for readable diffs",
        url: "https://git-scm.com",
      },
      {
        name: "Homebrew",
        description: "Installs my apps and command-line tools",
        url: "https://brew.sh",
      },
      {
        name: "Node.js",
        description: "JavaScript runtime, installed with mise",
        url: "https://nodejs.org",
      },
      {
        name: "Claude Code",
        description: "Coding agent in the terminal",
        url: "https://claude.com/product/claude-code",
      },
    ],
  },
  {
    label: "Shell",
    command: "cat ~/.zshrc",
    tools: [
      {
        name: "My .dotfiles",
        description: "Zsh, prompt, aliases and command-line tools",
        url: "https://dotfiles.ryck.dev/",
      },
    ],
  },
  {
    label: "Homelab",
    command: "cat /etc/hosts",
    tools: [
      {
        name: "NAS",
        description: "Custom build in a Fractal Node 304, running Unraid",
        url: "https://unraid.net",
      },
      {
        name: "kisima",
        description:
          "HP Elite Mini 800 G9, Intel i5-12500T, 32 GB, on Ubuntu 24.04",
        url: "https://hp.com/ie-en/products/desktops/product-details/product-specifications/2101272903",
      },
      {
        name: "shimo",
        description:
          "HP Elite Mini 800 G9, Intel i5-12500T, 16 GB, on Ubuntu 24.04",
        url: "https://hp.com/ie-en/products/desktops/product-details/product-specifications/2101272903",
      },
      {
        name: "JetKVM",
        description: "Keyboard, screen and mouse of a server, from a browser",
        url: "https://jetkvm.com",
      },
    ],
  },
  {
    label: "Smart home",
    command: "ls ~/home",
    tools: [
      {
        name: "Homey Pro",
        description: "Hub that ties all of it together",
        url: "https://homey.app/en-gb/homey-pro/",
      },
      {
        name: "Google Nest Hub",
        description: "Smart display",
        url: "https://store.google.com/gb/product/nest_hub_2nd_gen",
        count: 2,
      },
      {
        name: "Google Home Mini",
        description: "Smart speaker",
        url: "https://en.wikipedia.org/wiki/Google_Nest_(smart_speakers)",
        count: 2,
      },
      {
        name: "Chromecast",
        description: "Streaming to the TV",
        url: "https://en.wikipedia.org/wiki/Chromecast",
        count: 2,
      },
      {
        name: "Nest Doorbell",
        description: "Video doorbell",
        url: "https://en.wikipedia.org/wiki/Google_Nest",
      },
      {
        name: "Nest Cam",
        description: "Indoor and outdoor cameras",
        url: "https://store.google.com/gb/product/nest_cam",
        count: 5,
      },
      {
        name: "Nest Protect",
        description: "Smoke and carbon monoxide alarm",
        url: "https://en.wikipedia.org/wiki/Google_Nest",
        count: 6,
      },
      {
        name: "LaMetric TIME",
        description: "Pixel clock, with notifications",
        url: "https://lametric.com/en-US/time",
      },
      {
        name: "Roomba",
        description: "Robot vacuums",
        url: "https://www.irobot.co.uk",
        count: 2,
      },
    ],
  },
  {
    label: "Network",
    command: "ubnt-device-info summary",
    aside: {
      label: "Community Fibre, 5 Gbps up and down",
      url: "https://communityfibre.co.uk",
    },
    tools: [
      {
        name: "UniFi Dream Machine SE",
        description: "Gateway and firewall",
        url: "https://store.ui.com/uk/en/products/udm-se",
      },
      {
        name: "UniFi Switch Pro 24",
        description: "Main switch, with a 10 Gb uplink",
        url: "https://store.ui.com/uk/en/products/usw-pro-24",
      },
      {
        name: "UniFi Switch Aggregation",
        description: "10 Gb SFP+ backbone",
        url: "https://store.ui.com/uk/en/products/usw-aggregation",
      },
      {
        name: "UniFi Switch 8 PoE",
        description: "Power and Ethernet around the house",
        url: "https://store.ui.com/uk/en/products/us-8-60w",
        count: 3,
      },
      {
        name: "UniFi Flex Mini",
        description: "Small switch on the desk",
        url: "https://store.ui.com/uk/en/products/usw-flex-mini",
      },
      {
        name: "U7 Pro XG",
        description: "Wi-Fi 7 access point, on 10 Gb",
        url: "https://store.ui.com/uk/en/products/u7-pro-xg",
      },
      {
        name: "U6 Pro",
        description: "Wi-Fi 6 access point",
        url: "https://store.ui.com/uk/en/products/u6-pro",
      },
      {
        name: "UniFi In-Wall HD",
        description: "Wi-Fi in the wall, with Ethernet ports",
        url: "https://store.ui.com/uk/en/products/uap-iw-hd",
        count: 2,
      },
    ],
  },
]
