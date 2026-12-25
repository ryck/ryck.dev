// The CV as a PDF, in the site's design. scripts/cv.ts compiles it on every
// build, with the resume's content (src/content/resume.ts) as `data`.

#let data = json(bytes(sys.inputs.data))

// The site's light theme, from src/styles.css
#let fg = rgb("#0a0a0a")
#let muted = rgb("#737373")
#let border = rgb("#e5e5e5")
#let surface = rgb("#f5f5f5")
#let primary = rgb("#a65f00")

#let sans = ("Inter",)
#let mono = ("JetBrains Mono",)

#set document(
  title: data.name + " - CV",
  author: data.name,
  keywords: ("CV", "resume", data.title),
  date: none,
)
#set page(
  paper: "a4",
  margin: (x: 15mm, top: 12mm, bottom: 14mm),
  footer: context {
    set text(font: mono, size: 7pt, fill: muted)
    link(data.url + "/resume")[#data.domain/resume]
    h(1fr)
    counter(page).display("1 / 1", both: true)
  },
)
#set text(font: sans, size: 9pt, fill: fg, lang: "en", region: "gb")
#set par(leading: 0.55em, spacing: 0.9em)
#show link: set text(fill: fg)

// A heading like the site's terminal sections: "❯ ls -lt ~/experience"
#let section(command, above: 12pt) = {
  v(above, weak: true)
  block(sticky: true, below: 8pt, {
    set text(font: mono, size: 8.5pt)
    text(fill: primary, weight: "medium")[❯]
    h(4pt)
    let (bin, ..rest) = command.split(" ")
    text(weight: "medium", bin)
    for part in rest {
      h(3.5pt)
      if part.starts-with("~") { text(fill: primary, part) } else { text(fill: muted, part) }
    }
  })
}

// Small mono pills, like the tags on the roles
#let pill(label) = box(
  stroke: 0.5pt + border,
  fill: surface,
  radius: 3pt,
  inset: (x: 4pt, y: 2.5pt),
  text(font: mono, size: 6.5pt, label),
)
#let pills(items) = items.map(pill).join(h(3pt))

// Header: logo, name and title, the contact details in columns, and a QR
// code to the resume page
#grid(
  columns: (auto, 1fr, auto),
  column-gutter: 10pt,
  align: horizon,
  image("logo.svg", width: 30pt),
  {
    text(size: 22pt, weight: "semibold", tracking: -0.4pt, data.name)
    linebreak()
    text(fill: muted, size: 10pt, data.title)
  },
  link(data.url + "/resume", image(bytes(data.qr), format: "svg", width: 44pt)),
)
#v(8pt)
#block(
  stroke: 0.5pt + border,
  radius: 6pt,
  inset: (x: 10pt, y: 8pt),
  width: 100%,
  {
    let item(label, value) = {
      text(font: mono, size: 6.5pt, fill: muted, label)
      linebreak()
      text(size: 8.5pt, value)
    }
    let tel = data.phone.replace(" ", "")
    grid(
      columns: (1fr, 1fr, 1fr),
      row-gutter: 7pt,
      item("email", link("mailto:" + data.email, data.email)),
      item("phone", link("tel:" + tel, data.phone)),
      item("based in", data.location),
      item("web", link(data.url, data.domain)),
      ..data.links.map(l => item(lower(l.label), link(l.href, l.text))),
    )
  },
)

#v(6pt)
#{
  set text(fill: muted, size: 8.5pt)
  set par(spacing: 0.7em)
  for paragraph in data.about [#paragraph #parbreak()]
}

// Experience, company by company, as on the site
#v(10pt)
#{
  section("ls -lt ~/experience", above: 0pt)
  for company in data.companies {
    block(breakable: true, below: 8pt, {
      block(sticky: true, below: 4pt, {
        set text(size: 10pt, weight: "semibold")
        if company.logo != none {
          box(baseline: 2pt, image(company.logo, width: 11pt, height: 11pt, fit: "contain"))
          h(5pt)
        }
        if company.url != none { link(company.url, company.name) } else { company.name }
        if company.now != none { h(4pt); text(size: 7.5pt, weight: "regular", fill: muted)[now #company.now] }
        if company.closed { h(4pt); text(size: 7.5pt, weight: "regular", fill: muted)[closed] }
        if company.country != none { h(4pt); text(size: 7.5pt, weight: "regular", fill: muted, company.country) }
        if company.current { h(4pt); box(baseline: -1pt, circle(radius: 2.2pt, fill: primary)) }
      })
      for role in company.roles {
        block(breakable: true, below: 6pt, inset: (left: 16pt), {
          // The title, with its dates on the same line
          block(sticky: true, below: 4pt, grid(
            columns: (1fr, auto),
            column-gutter: 8pt,
            text(weight: "medium", size: 9pt, role.title),
            text(fill: muted, size: 7.5pt)[#role.start – #role.end #text(fill: border)[|] #role.length],
          ))
          if role.highlights.len() > 0 {
            set text(fill: muted, size: 8pt)
            set list(marker: text(fill: border)[•], indent: 1pt, body-indent: 4pt, spacing: 0.35em)
            list(..role.highlights)
          }
          if role.tags.len() > 0 { v(1pt); pills(role.tags) }
        })
      }
    })
  }
}

// Skills, two columns of groups
#section("ls ~/skills", above: 14pt)
#grid(
  columns: (1fr, 1fr),
  column-gutter: 16pt,
  row-gutter: 7pt,
  ..data.skills.map(group => {
    let content = block(breakable: false, {
      text(weight: "semibold", size: 8.5pt, group.name)
      v(4pt, weak: true)
      // Rows of pills, close but not touching
      set par(leading: 0.4em)
      pills(group.items)
    })
    if group.wide { grid.cell(colspan: 2, content) } else { content }
  }),
)

// Languages, on one line
#section("locale -a", above: 14pt)
#{
  set text(size: 8.5pt)
  data.languages.map(l => {
    text(weight: "semibold", l.name)
    if "native" in l { h(3pt); text(fill: muted, lang: l.code, l.native) }
    text(fill: muted)[ · #l.level]
  }).join(h(16pt))
}

// Education, side by side like the skills
#section("cat ~/education", above: 14pt)
#grid(
  columns: (1fr, 1fr),
  column-gutter: 16pt,
  ..data.education.map(q => block(breakable: false, {
    text(weight: "semibold", size: 9pt, q.english)
    linebreak()
    text(fill: muted, size: 8pt)[#q.school, #q.country #h(4pt)·#h(4pt) #q.start – #q.end]
    linebreak()
    text(fill: muted, size: 8pt, style: "italic", lang: "es", q.title)
    linebreak()
    text(fill: muted, size: 8pt, q.equivalent)
  })),
)

#v(6pt)
#align(right, text(fill: muted, size: 8pt, style: "italic")[References available on request.])
