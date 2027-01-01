---
title: Using AI
description: How I use Claude in my homelab to learn new tools, keep on top of security news and try ideas out
date: 2026-12-31
category: ai
images: ["/using-ai.svg"]
tech: ["Claude", "Automation", "Todoist", "Notion", "GitHub"]
---

I mainly use AI to learn, rather than to copy and paste answers. When something breaks, I want to know why it broke, so I can fix it myself next time. I use AI in my homelab to learn new tools, automate the boring bits, and try ideas out quickly.

## How it helps me

- **Less searching:** the research for my morning brief is done before I'm up, so I start the day knowing what matters instead of checking lots of different sites.
- **Clearer priorities:** it goes through my to-do list and picks out the one to three things that matter most.
- **Nothing gets lost:** if I think of something when I'm out and about, I can say it out loud and it goes into Todoist or Notion.
- **Tasks in Todoist:** this is where I keep my to-do list and plan things out. Claude can add tasks and look through what's there.
- **Notes in Notion:** this is for notes, documentation and talking ideas through, including my homelab and what I'm learning. Claude can add to it as I go.
- **Less repetition:** it can make a change, run the build and open a pull request, and I review the result.

I still make the decisions. It does the gathering and the groundwork.

## My morning brief

When I say "morning" to Claude, it reads me a short brief that I can listen to in the car. It covers:

- The weather and anything to watch for on the roads
- What's on my to-do list, and what matters most that day
- New vulnerabilities and patches in the areas I care about
- Tech news, new releases and one thing to learn
- A practice question for my RHCSA, which I answer out loud

It's built as a Claude skill, which is a set of written instructions that Claude follows each time. A scheduled task does the research overnight and saves it in Todoist, so the brief is ready when I am.

### What I look for

There are far more vulnerabilities announced each day than I could read, so the brief filters them for me. I'm most interested in a few broad areas: Linux, virtualisation, containers, networking and the open source tools around them.

For each one, I want to know:

- What it is, in plain English
- Whether it's already being used in attacks
- Whether there's a fix yet, or only a workaround
- Whether it needs doing today, this week or can wait

Anything outside those areas only gets a mention if it's big news or I'd learn something from it.

### Staying up to date

Technology moves quickly, so the brief is also how I keep up with it. Alongside the security news, it gives me:

- Important updates and end of support dates, so I can plan ahead
- A couple of tech stories, on things like Linux, Kubernetes, automation and AI, and why they matter to me
- One idea from the day's news, explained simply enough that I could explain it to someone else

### The rules it follows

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
- **Be careful what you share.** Passwords, keys and other sensitive details don't belong in a chat.

## What's next

I want to build an AI agent that runs on my own homelab hardware and helps with patching and maintenance.

This page was drafted with Claude too.
