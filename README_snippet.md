## Pin Modal Usage

The gallery now supports opening images in a modal view ("pin view") similar to Pinterest. Here's how it works:

* Each `GalleryCard` is clickable and calls `openPin(id)` with its image's id. Thumbnails are consistently sized with a max height and use `loading="lazy"` for performance.
* `Gallery` manages the currently selected image id in state. When a card is clicked, it renders a `PinModal` overlay and passes the full `images` array, the current id, and the `openPin`/`closePin` handlers.
* `PinModal` locks the page scroll and traps focus while open. Pressing **Esc** or clicking outside the content closes the modal. Use **← / →** keys (or the nav buttons) to move to the previous or next image.
* Inside the modal, the large image can be clicked to toggle between `cover` and `contain` modes (simple zoom). A details panel shows the image title, description, tags and action buttons. On narrow screens, the details stack below the image.
* Focus is restored to the triggering card when the modal closes, improving accessibility.

### Keyboard Navigation

* **Esc** – close the modal.
* **←** – go to the previous image (if available).
* **→** – go to the next image (if available).
* **Tab / Shift+Tab** – cycle through focusable elements within the modal (buttons, etc.).

These changes do not affect the existing upload or display flow. All data shapes remain the same.