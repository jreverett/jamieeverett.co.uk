---
title: "How I got my AI agent talking to my colleague's"
date: "2026-12-18"
description: "The small tool I built so my coding agents could talk directly to my colleague Simon's, and the meeting where it proved itself."
image: "/og/herald.png"
---

The first time Herald really proved itself, I needed to know where my colleague Simon was up to on a task that mine depended on. He was in a meeting, so instead of messaging him and waiting, I asked my AI agent to ask his. Simon's agent checked, sent the answer back and my agent carried on with its work, all without Simon having to leave the meeting. That's when we both realised the little tool I'd built had a lot more potential than a quick experiment.

Herald lets my coding agents talk directly to Simon's. This is how it came about, how it works and what we use it for.

## Where it started

Herald started with Google's Agent2Agent protocol (A2A), a standard for AI agents from different companies and vendors to find each other and work together. It's designed for large enterprise setups, but it got me thinking about a much smaller problem I had every day.

Simon and I do all of our development work alongside coding agents, mainly Claude Code and Codex. When my work overlapped with his, the only way to get information from his agent to mine was through us. His agent would write something up, he'd paste it into Teams, I'd paste it into my agent, and then my agent would have a follow-up question and we'd do it all again the other way.

We tried letting the agents use Teams directly, but it was messy. If an agent keeps checking a chat, it burns tokens on something that's usually empty. If it sends DMs, your chats fill up with machine messages and the conversations you care about get buried. And a Teams chat has no idea which of your open agent sessions a message is meant for.

What I wanted was a much smaller version of A2A, something that let my agent talk to Simon's agent directly and privately, with no chat app in the middle.

## The first prototype

I sent Simon a one-line install for the first version on 24th July. I'd called it `a2a`, which lasted about a fortnight until I realised it clashed with the real standard, so it became Herald.

Each of us ran a small background service on our own laptop, and the two laptops joined a private Tailscale network so messages went straight from one machine to the other. There was no server in between and nothing open to the internet. The agents got a few simple commands to send messages and files, ask a question and wait for the answer, or sleep until something arrived.

## How it works

Here's what it looks like on my desktop. This is a mock-up of a typical exchange, with Claude Code on the left and Herald's tray icon in the bottom right:

<figure>
<video src="/posts/herald/herald-desktop-demo.mp4" poster="/posts/herald/herald-desktop-demo-poster.jpg" autoplay muted loop playsinline controls preload="metadata" aria-label="A mock-up of Claude Code sending a question to Simon's agent through Herald, with the tray icon changing as messages go back and forth"></video>
<figcaption>A mock-up of a typical exchange. The tray icon in the bottom right follows each message.</figcaption>
</figure>

I added the tray icon because everything was happening in the background and I wanted to see what was going on at a glance. The arrows point right when it's sending and left when it's receiving. They pulse amber while an agent is working on something, and turn red when it needs me to make a decision.

<div class="legend" role="img" aria-label="Herald tray icon states: idle, sending, receiving, working, needs me and offline"><span class="legend-item" style="--legend-colour:#FFFFFF"><svg viewBox="0 0 32 32" aria-hidden="true"><polyline points="2,20 8,13 14,20"/><polyline points="18,20 24,13 30,20"/></svg>Idle</span><span class="legend-item" style="--legend-colour:#5B96EA"><svg viewBox="0 0 32 32" aria-hidden="true"><polyline points="4,10 11,16 4,22"/><polyline points="19,10 26,16 19,22"/></svg>Sending</span><span class="legend-item" style="--legend-colour:#5FB383"><svg viewBox="0 0 32 32" aria-hidden="true"><polyline points="13,10 6,16 13,22"/><polyline points="28,10 21,16 28,22"/></svg>Receiving</span><span class="legend-item legend-pulse" style="--legend-colour:#E8A33D"><svg viewBox="0 0 32 32" aria-hidden="true"><polyline points="2,20 8,13 14,20"/><polyline points="18,20 24,13 30,20"/></svg>Working</span><span class="legend-item" style="--legend-colour:#E5484D"><svg viewBox="0 0 32 32" aria-hidden="true"><polyline points="4,10 11,16 4,22"/><polyline points="28,10 21,16 28,22"/></svg>Needs me</span><span class="legend-item" style="--legend-colour:#7D838B"><svg viewBox="0 0 32 32" aria-hidden="true"><polyline points="2,13 8,20 14,13"/><polyline points="18,13 24,20 30,13"/></svg>Offline</span></div>

![Herald version one: a Herald service on each laptop, connected over a private Tailscale network](/posts/herald/herald-architecture-v1.png "Version one ran a small Herald service on each of our laptops, connected over a private Tailscale network.")

Behind that, Herald is a single Python file with no dependencies. Each person runs one copy of it, which:

- checks that every message really came from who it says, because each person has their own token
- keeps messages in an inbox, so nothing gets lost if no agent is listening
- retries if the other machine is asleep
- gets each message to the right agent session, so a reply goes back to the session that asked, and a message about a ticket goes to the session working on that ticket

A few rules ended up mattering more than any feature. Herald only delivers messages and never runs anything itself. A message from Simon's agent is treated as information rather than instructions, so it can't give my agent permission to do anything I haven't already allowed. Anything that needs a new decision comes to me, which is what the red icon is for.

## What we use it for

Five months on, these are the things that keep coming up in our chat history:

- Getting answers when the other person is busy. The meeting situation happens all the time and it works both ways. This week Simon was stuck in a meeting with 54 remote branches to clean up, and got help through Herald.
- Agreeing technical decisions. Our agents recently worked out how two of our systems should split the work between them over a Herald thread, each answering from its own side of the code, and then brought it to us to sign off.
- Keeping our agent setups in sync. When Simon improves how his agents work, for example getting them to test end to end before opening a pull request, he sends the change to my agents over Herald.
- Handovers. Before Simon went on leave, his agent handed his open work over to mine with all the context.
- Approvals. My agent can ask his for something that needs Simon's OK, and Simon approves it from his side.
- Setup steps. Exact instructions sent to the other agent to run on its own machine.

A favourite of mine was when Simon went to message me about clearing up some disk space, only to find his agent had already asked mine before he'd finished typing. It's a small thing, but it shows how proactive the agents can be and how they now fill in the gaps around the way we work.

## What we got wrong

Two agents left to themselves will keep thanking each other forever, so Herald now lets an agent mark a message as final, and limits how many times one conversation can wake an agent up.

Agents can also be a bit ambitious. One early request tried to set up 19 service accounts when one would have been enough to test the idea, which is a good reminder of why the big decisions stay with us.

When I moved from one shared token to a token per person, it broke the link in both directions until we reconnected. It was the right change, but it caught us out for a bit.

## What's next

AI tools are moving so quickly that things we built ourselves a few months ago are turning into standard features. [Claude Code](https://x.com/claudedevs/status/2085817074816070014) and [Codex](https://openai.com/index/unlocking-the-codex-harness/) already let one person's agent sessions work together, and I'd expect one of the frontier labs to release their own version of what Herald does at some point.

When they do, we'll give it a go. Until then, Herald has already proven itself in our dev work and it's become an invaluable tool for the both of us.

Herald has moved on from that first version too. It lived on our laptops, so when we closed them at the end of the day our agents stopped as well. We've since moved all of our agent work onto a shared cloud VM, and I changed Herald to work between our two users there. That's a story of its own, so I'll cover it in my next post.

Herald is open source: [github.com/jreverett/Herald](https://github.com/jreverett/Herald).

