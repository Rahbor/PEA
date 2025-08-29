import React, { useState, useEffect, useRef } from 'react';
import useLockBodyScroll from '../hooks/useLockBodyScroll';
import useKeyPress from '../hooks/useKeyPress';

/**
 * A modal/lightbox to display a single image in large view along with details.
 * Provides keyboard navigation (left/right arrows) and escape to close. When
 * open, body scrolling is locked and focus is trapped inside the modal.
 *
 * Props:
 * - images: array of image objects with id, src, title, desc, tags
 * - currentId: id of the image to display
 * - openPin: function to call with an image id to navigate
 * - onClose: function to close the modal
 */
export default function PinModal({ images = [], currentId, openPin, onClose }) {
  // Determine the index of the current image
  const initialIndex = images.findIndex((img) => img.id === currentId);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);
  const contentRef = useRef(null);
  const prevFocusedElement = useRef(null);

  // When currentId changes, update the currentIndex
  useEffect(() => {
    const newIndex = images.findIndex((img) => img.id === currentId);
    if (newIndex !== -1) {
      setCurrentIndex(newIndex);
    }
  }, [currentId, images]);

  // Lock body scroll when modal is open
  useLockBodyScroll(true);

  // Save the previously focused element to restore focus on close
  useEffect(() => {
    prevFocusedElement.current = document.activeElement;
    // Move focus to modal content
    if (contentRef.current) {
      contentRef.current.focus();
    }
    return () => {
      // Restore focus to previously focused element
      if (prevFocusedElement.current && typeof prevFocusedElement.current.focus === 'function') {
        prevFocusedElement.current.focus();
      }
    };
  }, []);

  // Key press handler for navigation and closing
  useKeyPress((event) => {
    if (!images || images.length === 0) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      if (currentIndex > 0) {
        const prevId = images[currentIndex - 1].id;
        openPin(prevId);
      }
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      if (currentIndex < images.length - 1) {
        const nextId = images[currentIndex + 1].id;
        openPin(nextId);
      }
    }
  });

  if (currentIndex < 0 || currentIndex >= images.length) return null;
  const currentImage = images[currentIndex];

  const handleOverlayClick = (e) => {
    // Only close if the click originated on the overlay (not on content)
    if (e.target.classList.contains('pin-modal')) {
      onClose();
    }
  };

  const toggleZoom = () => {
    setZoomed((prev) => !prev);
  };

  const goPrev = () => {
    if (currentIndex > 0) {
      openPin(images[currentIndex - 1].id);
    }
  };
  const goNext = () => {
    if (currentIndex < images.length - 1) {
      openPin(images[currentIndex + 1].id);
    }
  };

  return (
    <div
      className="pin-modal open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
      onClick={handleOverlayClick}
    >
      <div
        className="pin-content open"
        ref={contentRef}
        tabIndex="-1"
      >
        {/* Close button */}
        <button className="pin-close-button" onClick={onClose} aria-label="Close">
          &times;
        </button>
        {/* Image navigation buttons */}
        {currentIndex > 0 && (
          <button className="pin-nav-button prev" onClick={goPrev} aria-label="Previous">
            &#10094;
          </button>
        )}
        {currentIndex < images.length - 1 && (
          <button className="pin-nav-button next" onClick={goNext} aria-label="Next">
            &#10095;
          </button>
        )}
        {/* Main content: image and details */}
        <div className="pin-body">
          <div className="pin-image" onClick={toggleZoom} style={{ cursor: zoomed ? 'zoom-out' : 'zoom-in' }}>
            <img
              src={currentImage.src || currentImage.url || currentImage.image || currentImage.filename}
              alt={currentImage.title}
              style={{ objectFit: zoomed ? 'contain' : 'cover' }}
            />
          </div>
          <div className="pin-details">
            <h2 id="pin-modal-title">{currentImage.title}</h2>
            {currentImage.desc && <p className="pin-desc">{currentImage.desc}</p>}
            {currentImage.tags && (
              <p className="pin-tags">{Array.isArray(currentImage.tags) ? currentImage.tags.join(', ') : currentImage.tags}</p>
            )}
            <div className="pin-actions">
              <button className="pin-action-button">Save</button>
              <button className="pin-action-button">Share</button>
              <button className="pin-action-button">Download</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}