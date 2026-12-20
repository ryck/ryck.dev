/**
 * Gives every avatar in public/images/avatars both a .webp and a .jpg, for the
 * QR code's flip side: WebP for browsers that take it, JPEG for the rest.
 *
 *   pnpm avatars
 *   pnpm avatars ~/Downloads/new-avatars
 *
 * With a folder, it first copies in the images there, named avatar_$style
 * from their file names without any number in front (09_chibi.jpg becomes
 * avatar_chibi), square and 320px, the size the card needs at 2x. Styles
 * already there are skipped, so a new picture never replaces an old one. Then
 * it makes
 * whichever format each avatar is missing; existing files are left alone.
 * New avatars still need adding to src/components/qr-flip.tsx.
 */
import { existsSync } from "node:fs"
import { readdir } from "node:fs/promises"
import { basename, extname, join } from "node:path"
import sharp, { type Sharp } from "sharp"

const DIR = "public/images/avatars"
const SIZE = 320
const IMAGE = /\.(jpe?g|png|webp|avif)$/i

const save = (image: Sharp, file: string) =>
  (extname(file) === ".webp"
    ? image.webp({ quality: 80 })
    : image.jpeg({ quality: 80, mozjpeg: true })
  ).toFile(file)

const source = process.argv[2]
if (source) {
  for (const name of (await readdir(source)).filter((f) => IMAGE.test(f))) {
    const style = basename(name, extname(name)).replace(/^\d+[_-]/, "")
    const file = join(DIR, `avatar_${style}.webp`)
    if (existsSync(file) || existsSync(join(DIR, `avatar_${style}.jpg`))) {
      console.log(`Skipped ${name}: avatar_${style} is already there`)
      continue
    }
    await save(sharp(join(source, name)).resize(SIZE, SIZE), file)
    console.log(`Added ${file}`)
  }
}

for (const name of await readdir(DIR)) {
  const ext = extname(name)
  if (ext !== ".webp" && ext !== ".jpg") continue
  const twin = join(
    DIR,
    basename(name, ext) + (ext === ".webp" ? ".jpg" : ".webp")
  )
  if (existsSync(twin)) continue
  // From the 320px copy, so it matches what's already there
  await save(sharp(join(DIR, name)), twin)
  console.log(`Made ${twin}`)
}
