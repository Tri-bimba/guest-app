# Dish Photo and Video Gallery

## Where to look

- Gallery carousel and video playback: [`src/components/MediaGallery.jsx`](../../src/components/MediaGallery.jsx)
- Media selection and gallery placement: [`src/pages/DishDetail.jsx`](../../src/pages/DishDetail.jsx)
- Menu-card image lazy loading: [`src/components/LazyImage.jsx`](../../src/components/LazyImage.jsx)

## Libraries and browser features

- **React** and its hooks manage carousel state and media loading.
- The gallery does not use a third-party carousel package. It uses touch events, CSS transforms, and `requestAnimationFrame`.
- Native **HTML `<img>` and `<video>`** elements render the media.
- Browser autoplay policies determine whether video sound can start immediately.

## How it works in plain English

1. The dish screen prefers its gallery photos; if none exist, it falls back to the dish thumbnail or main image. It also adds the dish's video(s).
2. The gallery initially loads the visible item and fits the complete photo/video into a box whose height is based on the first media item's aspect ratio.
3. Guests swipe left/right or select a position dot to move between items. The carousel wraps from the last item back to the first.
4. Nearby items are warmed after the visible item loads or the guest starts interacting. Videos are activated when shown; the next video may preload only its metadata.
5. Videos loop without visible controls. If the browser blocks autoplay with sound, playback begins muted and the gallery asks for a user interaction to enable sound.
6. If there is no media, the gallery renders the dish page's supplied placeholder.

## Useful code

Only the selected video is actively played; an inactive video is paused:

```js
if (!active) {
  video.pause();
  return undefined;
}
video.muted = false;
video.volume = 1;
const attempt = video.play();
```

Carousel gestures, image sizing, warm loading, and autoplay fallback are implemented in [`src/components/MediaGallery.jsx`](../../src/components/MediaGallery.jsx).

## Business rules to know

- Gallery media is displayed with `object-fit: contain`, so the complete uploaded image/video frame remains visible.
- Dish-card images use a separate `LazyImage` component, which starts loading shortly before the card scrolls into view.
- The gallery itself does not open a separate zoom/full-screen viewer.
