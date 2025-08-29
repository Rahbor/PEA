import React from 'react';

/**
 * Card component for displaying an image thumbnail in the masonry grid.
 * Applies a maximum height and object-fit cover to ensure a consistent
 * thumbnail size. On click, triggers the provided openPin callback
 * with the image's id.
 *
 * Props:
 * - image: { id, src, title, desc, tags, ... }
 * - openPin: (id: string | number) => void
 */
export default function GalleryCard({ image, openPin }) {
  const handleClick = () => {
    if (openPin) openPin(image.id);
  };
  // Determine image source field; support different property names
  const src = image.src || image.url || image.image || image.filename;
  return (
    <div
      className="gallery-card"
      role="button"
      tabIndex="0"
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      <img
        src={src}
        alt={image.title}
        loading="lazy"
        className="gallery-card-image"
        style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '8px' }}
      />
    </div>
  );
}