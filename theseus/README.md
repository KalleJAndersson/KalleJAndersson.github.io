# Plank by Plank: The Ship of Theseus (prototype)

Play it at `/theseus/` on the GitHub Pages site, or locally with any static server:

```
python3 -m http.server   # then open http://localhost:8000/theseus/
```

Built with [Phaser 3](https://phaser.io) (v3.90, vendored in `lib/`, MIT licence), so it can be wrapped with Electron for a Steam build later. All art is placeholder geometry drawn at runtime.

## Concept

You captain the *Theseus*, an old ship held together by memory. Each original part carries a story: a carved name, a scorch mark, a tally of storms.

**Loop**

1. **Voyage** (about 30 seconds): steer between rocks (W/S, arrows, or hold the mouse/touch) and pick up cargo barrels. Rocks crack the planks they hit. Broken planks leak, so hold SPACE to bail. A broken rudder makes steering sluggish, and a broken sail or mast makes the voyage longer.
2. **Port**: salt and time wear down every part. Click a part to inspect it and replace it for gold. Replacing an original part shows its memory one last time before it is carted away.
3. Repeat for 12 voyages, or until no original part is left.

**The twist.** A woman with a cart collects every part you discard. As the pile grows, rumours spread of something taking shape in the old dry dock. At the end, two ships stand in the harbour: yours, and one rebuilt from your discarded originals. The harbourmaster asks which one is the *Theseus*, and you choose one of four endings (continuity, matter, both, or neither).

**Memory as a mechanic.** New parts start with "No stories yet", but a replacement that survives a rock strike earns its own memory, so the new ship slowly becomes storied too.

## Ideas for after the prototype

- Crew members who also get replaced over time (the same question, asked about people).
- Ports and routes with a map, cargo contracts, and storms.
- Patching vs replacing, and the option to buy back discarded parts from the scavenger.
- Real art and sound, a save system, and Steam achievements for each ending.
