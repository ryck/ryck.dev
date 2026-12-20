/**
 * Adds avatars for the QR code's flip side, from a folder of images:
 *
 *   pnpm avatars ~/Downloads/new-avatars
 *
 * Each is named avatar_$style from its file name without any number in front
 * (09_chibi.jpg becomes avatar_chibi.jpg), and made a square 512px JPEG in
 * public/images/avatars. Styles already there are skipped, so a new picture
 * never replaces an old one. New avatars still need adding to
 * src/components/qr-flip.tsx.
 */
import { existsSync } from "node:fs"
import { readdir } from "node:fs/promises"
import { basename, extname, join } from "node:path"
import sharp from "sharp"

const DIR = "public/images/avatars"
const SIZE = 512
const IMAGE = /\.(jpe?g|png|webp|avif)$/i

const source = process.argv[2]
if (!source) {
  console.error("Usage: pnpm avatars <folder of images>")
  process.exit(1)
}

for (const name of (await readdir(source)).filter((f) => IMAGE.test(f))) {
  const style = basename(name, extname(name)).replace(/^\d+[_-]/, "")
  const file = join(DIR, `avatar_${style}.jpg`)
  if (existsSync(file)) {
    console.log(`Skipped ${name}: avatar_${style} is already there`)
    continue
  }
  await sharp(join(source, name))
    .resize(SIZE, SIZE)
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile(file)
  console.log(`Added ${file}`)
}
