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

## Studio controls and project data

The room starts with the original layered illustration. Use Work for the selected projects and archive, Lab for the pendulum and studies, B for the contour drawing, and G to pick up and throw loose objects. Both modes are opt-in. Playing a tape only changes the monitor. The window follows Taipei time unless a visitor chooses a lighting preset. The guide opens with the question mark.

- `projects.js` groups the work by role, project and available cuts. The first six cases are featured. The original monitor tape list is in `room.js`.
- `studio.js` handles the gallery, player, audio, camera controls, lab and optional physics. `studio.css` holds lighting and responsive layouts.
- `production.html` links to the original YouTube upload. Keep unreleased work, crew contact details and financial records out of this folder.
- The 26-second showreel has separate desktop and mobile encodes and a still poster. The inline preview respects reduced motion and data saving.
- Direct entrances are `index.html#work`, `#about`, `#lab` and `#contact`.

When changing the room, check touch panning, keyboard and mouse, portrait and landscape. Check the rightmost drawings, watch all tapes, compare the lighter plate, open and reverse the door, throw a prop, return to Room and verify the object is back in place. Check the public guestbook with a read only. Use a mock for any write test.
