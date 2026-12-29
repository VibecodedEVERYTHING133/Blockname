# Blockname

A block editor in the browser for making Friday Night Funkin' Codename Engine mods.
Open it at https://vibecodedeverything133.github.io/Blockname/

## Files

| File | What is in it |
| --- | --- |
| `index.html` | The page layout |
| `css/style.css` | How it looks |
| `js/blocks.js` | Every block |
| `js/generate.js` | Turns blocks into HScript |
| `js/project.js` | Saving, opening, examples and **Download mod** |
| `js/assets.js` | Your files and the game files |
| `js/preview.js`, `js/pickers.js` | The preview and the pretend Play State |
| `js/timeline.js`, `js/tools.js` | Song timeline, full screen, block search |
| `js/shaders.js`, `js/stages.js`, `js/characters.js`, `js/weeks.js` | The editors |
| `js/shaderblocks.js` | Blocks for building shaders |
| `js/check.js` | Check my mod |
| `js/core.js`, `js/main.js` | Start of the page |

The scripts share one global scope and load in the order listed at the end of `index.html`.
When you change a file, raise the `?v=` number there so browsers do not keep the old copy.

Fan-made. Not affiliated with Codename Engine or Friday Night Funkin'.
