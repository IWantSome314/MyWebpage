---
title: Using AI
description: How I use Claude to learn, get a morning brief and keep this website up to date
date: 2026-12-31
category: ai
images: ["/using-ai.svg"]
tech: ["Claude", "Automation", "Todoist", "GitHub"]
---

I mainly use AI to learn, rather than to copy and paste answers. When something breaks, I want to know why it broke, so I can fix it myself next time. Recently I've also been using Claude for day-to-day jobs. These are the main ones so far.

## My morning brief

When I say "morning" to Claude, it reads me a short brief that I can listen to in the car. It covers:

- The weather and anything to watch for on the roads
- What's on my to-do list, and what matters most that day
- Security problems and patches for the kind of systems I run
- A bit of tech news and one thing to learn
- A practice question for my RHCSA, which I answer out loud

It's built as a Claude skill, which is a set of written instructions that Claude follows each time. A scheduled task does the research overnight and saves it in Todoist, so the brief is ready when I am.

The instructions are what keep it useful. Some of the rules in there are:

- Check the vendor's own advisory before saying a patch is out
- Say "check this" instead of assuming I'm affected
- Never tick off a security task unless I say it's done
- Keep it short on a quiet day

## Updating this website

I used to find adding a project to this site over-complicated. With Claude explaining each step, I upgraded Astro, set up a content collection and built one page template for every project. Now a new project is just one Markdown file, and its homepage card is added automatically.

I can also ask Claude to make a change for me, even by voice. It works on its own branch and opens a pull request. Nothing goes live until I say so.

## What I've learned

- **It can be wrong.** While fixing a build error, Claude first blamed a comment. The real problem was a missing `</script>` tag, which we only found by looking at the actual code.
- **Test the whole thing.** My site worked in development, but the full build failed on pages I hadn't opened. Running the full build before merging catches that.
- **Keep a person in charge.** Branches and pull requests work just as well for checking AI changes as they do for checking my own.
- **Be careful what you share.** Passwords, keys and sensitive work details don't belong in a chat.

## What's next

I want to build an AI agent that runs on my own homelab hardware and helps with patching and maintenance.

This page was drafted with Claude too.
