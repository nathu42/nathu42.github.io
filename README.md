# Nathaniel Hu Portfolio

An interactive hand-drawn room and a work index in English, with original project titles.

- `index.html`, `room.css`, and `room.js` make up the interactive room.
- `list.html` is the work index. `video.html`, `motion.html`, `art.html`, and `dev.html` are the category pages.
- The former `en/` URLs forward to the equivalent English pages.
- Room artwork and coordinates are in `img/room2/`. Videos and cover images are in `media/` and `posters/`.

## Local preview

Run `python3 -m http.server 8765` in the project directory, then open [the local preview](http://localhost:8765/).

## Deployment and guestbook

GitHub Pages publishes the root of the `main` branch of `nathu42/nathu42.github.io`. The public site is [nathu42.github.io](https://nathu42.github.io/).

The GitHub Pages site calls the [guestbook API on the Netlify project nathu05](https://nathu05.netlify.app/api/guestbook). The Netlify version of the site uses the same endpoint on its own domain. `netlify/functions/guestbook.mjs` stores messages in the `guestbook` Netlify Blobs store at key `board`.

## Room lighting artwork

The room uses pre-rendered light states to keep panning and video playback lightweight. The layered source is `Untitled_Artwork 3.psd`.

1. With `psd-tools` available in Python, run `python3 tools/extract-room-layers.py /path/to/room.psd /tmp/room-layers`.
2. With `sharp` available to Node, run `node tools/render-room-light.cjs /tmp/room-layers /tmp/room-render`.
3. Copy the generated WebP files into `img/room2/`, keeping the `art/wall/` path for the wall previews.
