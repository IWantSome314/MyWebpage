# hamishhunter.co.uk

My personal website: who I am, what I've worked on, and write-ups of my homelab projects.

**Live site:** [hamishhunter.co.uk](https://hamishhunter.co.uk)

Built with [Astro](https://astro.build) and [Tailwind CSS](https://tailwindcss.com), and hosted on GitHub Pages.

## Run it locally

You need Node.js 22.23.4 or newer. npm comes with it.

```bash
git clone https://github.com/IWantSome314/MyWebpage.git
cd MyWebpage
npm install
npm run dev
```

Then open the address it prints, usually `http://localhost:4321`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts a local server that updates as you edit |
| `npm run build` | Builds the full site into `dist/`, the same way the live deploy does |
| `npm run preview` | Serves the built site locally |

## Add a project

Each project is one Markdown file in `src/content/projects/`. The page and its homepage card are both made from that file.

1. Create a file such as `src/content/projects/my-project.md`. The file name becomes the address, so this one would be `/my-project`.
2. Start it with these details:

   ```md
   ---
   title: My project
   description: One sentence for the homepage card
   date: 2027-01-31
   category: homelab
   images: ["/my-project.png"]
   tech: ["Linux", "Proxmox"]
   ---

   A short introduction.

   ## Goals

   What I wanted to do.
   ```

3. Put the card images in `public/`. If there's more than one, the card rotates through them.
4. Run `npm run build`. If a detail is missing, the build stops and says which one.

Each `##` heading gets a link at the top of the page. Projects are sorted by date, newest first.

## Update everything else

| To change | Edit |
| --- | --- |
| Intro and contact links | `src/data/home.json` |
| CV | `public/hamish-hunter-cv.pdf` |
| Career | `src/data/career.json` |
| Skills | `src/data/tech.json` |
| Goals | `src/data/goals.json` |
| Colour theme | `src/config.ts` |
| Project page layout | `src/pages/[project].astro` |
| Details each project needs | `src/content.config.ts` |

## Making changes

`main` is the live site. Every push to it runs [the deploy workflow](.github/workflows/deploy.yml), which builds the site and publishes it. If the build fails, the live site stays as it was.

So changes go on a branch first:

1. Create a branch: `git switch -c my-change`
2. Make the change and run `npm run build`
3. Push it and open a pull request
4. Merge it into `main` to put it live

## Credits

Based on the [Career Portfolio theme](https://astro.build/themes/details/career-portfolio-data-driven-astro-ssg/) by Nabil Akhunjee, used under the [MIT License](LICENSE).
