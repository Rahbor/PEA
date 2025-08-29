import React, { useState } from 'react';
import GalleryCard from './GalleryCard';
import PinModal from './PinModal';

/**
 * Gallery component renders a masonry grid of images. Clicking a card
 * opens the PinModal. Provides openPin and closePin functions as part
 * of its minimal API.
 *
 * Props:
 * - images: array of image objects with id, src, title, desc, tags, etc.
 */
export default function Gallery({ images = [] }) {
  const [selectedId, setSelectedId] = useState(null);

  const openPin = (id) => {
    setSelectedId(id);
  };

  const closePin = () => {
    setSelectedId(null);
  };

  return (
    <div className="gallery-container">
      <div className="gallery">
        {images.map((img) => (
          <GalleryCard key={img.id} image={img} openPin={openPin} />
        ))}
      </div>
      {selectedId && (
        <PinModal
          images={images}
          currentId={selectedId}
          openPin={openPin}
          onClose={closePin}
        />
      )}
    </div>
  );
}