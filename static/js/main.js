// Client-side script for infinite scroll and search functionality
document.addEventListener('DOMContentLoaded', () => {
    const gallery = document.querySelector('.gallery');
    const sentinel = document.getElementById('scroll-sentinel');
    const searchInput = document.getElementById('search-input');
    let page = 1;
    let query = '';
    let loading = false;
    let hasMore = true;

    /**
     * Fetch images from the backend API and append them to the gallery.
     * When reset is true, clear existing images and restart pagination.
     */
    function fetchImages(reset = false) {
        if (loading || (!hasMore && !reset)) return;
        loading = true;
        const url = `/api/images?page=${page}&q=${encodeURIComponent(query)}`;
        fetch(url)
            .then(response => response.json())
            .then(data => {
                hasMore = data.has_more;
                if (reset) {
                    gallery.innerHTML = '';
                    page = 1;
                }
                data.images.forEach(item => {
                    const wrapper = document.createElement('div');
                    wrapper.className = 'polaroid';
                    wrapper.dataset.id = item.id;
                    // Image element
                    const img = document.createElement('img');
                    img.src = `/static/uploads/${item.filename}`;
                    img.alt = item.title;
                    img.loading = 'lazy';
                    // Caption element
                    const caption = document.createElement('div');
                    caption.className = 'caption';
                    caption.textContent = item.title;
                    // Delete button
                    const delBtn = document.createElement('button');
                    delBtn.className = 'delete-button';
                    delBtn.innerHTML = '&times;';
                    delBtn.title = 'Delete';
                    delBtn.addEventListener('click', (e) => {
                        e.stopPropagation();
                        const imageId = item.id;
                        deleteImage(imageId, wrapper);
                    });
                    // Append elements
                    wrapper.appendChild(img);
                    wrapper.appendChild(delBtn);
                    wrapper.appendChild(caption);
                    // Click event to open modal
                    wrapper.addEventListener('click', () => {
                        openModal(item);
                    });
                    gallery.appendChild(wrapper);
                });
                // Increment page only after appending results
                if (!reset) {
                    page += 1;
                }
            })
            .catch(error => {
                console.error('Error fetching images:', error);
            })
            .finally(() => {
                loading = false;
            });
    }

    // IntersectionObserver callback to load more images when the sentinel is visible
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                fetchImages();
            }
        });
    }, {
        root: null,
        rootMargin: '0px',
        threshold: 1.0
    });

    if (sentinel) {
        observer.observe(sentinel);
    }

    // Handle search input: reload the gallery with filtered results
    searchInput.addEventListener('input', () => {
        query = searchInput.value.trim();
        hasMore = true;
        page = 1;
        fetch(`/api/images?page=1&q=${encodeURIComponent(query)}`)
            .then(response => response.json())
            .then(data => {
                hasMore = data.has_more;
                gallery.innerHTML = '';
                data.images.forEach(item => {
                    const wrapper = document.createElement('div');
                    wrapper.className = 'polaroid';
                    const img = document.createElement('img');
                    img.src = `/static/uploads/${item.filename}`;
                    img.alt = item.title;
                    const caption = document.createElement('div');
                    caption.className = 'caption';
                    caption.textContent = item.title;
                    wrapper.appendChild(img);
                    wrapper.appendChild(caption);
                    gallery.appendChild(wrapper);
                });
                page = 2; // next page starts at 2 after initial search results
            })
            .catch(error => {
                console.error('Search error:', error);
            });
    });

    // Initial load
    fetchImages();

    /* ------------------------- Modal and Delete functionality ------------------------- */
    const modal = document.getElementById('image-modal');
    const modalImg = document.getElementById('modal-img');
    const modalTitle = document.getElementById('modal-title');
    const modalCategory = document.getElementById('modal-category');
    const modalCloseBtn = modal.querySelector('.modal-close');

    /**
     * Open the image modal with the provided item details. Defer loading
     * large images until open. Title and category are displayed if present.
     *
     * @param {Object} item Image metadata object returned from API.
     */
    function openModal(item) {
        if (!item) return;
        // Set image source and details
        modalImg.src = `/static/uploads/${item.filename}`;
        modalImg.alt = item.title;
        modalTitle.textContent = item.title || '';
        modalCategory.textContent = item.category ? `Category: ${item.category}` : '';
        // Show modal
        modal.classList.add('open');
        // Prevent background scroll
        document.body.style.overflow = 'hidden';
    }

    /**
     * Close the modal and restore background scroll.
     */
    function closeModal() {
        modal.classList.remove('open');
        // Clear image source to free memory
        modalImg.src = '';
        document.body.style.overflow = '';
    }

    // Close modal on overlay or close button click
    modal.addEventListener('click', (e) => {
        // Only close when clicking on the overlay (not inner content)
        if (e.target === modal || e.target.classList.contains('modal-close')) {
            closeModal();
        }
    });
    // Close modal on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('open')) {
            closeModal();
        }
    });

    /**
     * Delete an image by ID via the API and remove its wrapper from the DOM on success.
     * If the API returns an error, display an alert.
     *
     * @param {number|string} imageId The ID of the image to delete.
     * @param {HTMLElement} wrapper The card DOM element to remove upon success.
     */
    function deleteImage(imageId, wrapper) {
        if (!imageId) return;
        // Confirm deletion from user
        const ok = confirm('Are you sure you want to delete this image?');
        if (!ok) return;
        fetch(`/api/delete/${imageId}`, {
            method: 'DELETE'
        })
            .then(response => {
                if (!response.ok) {
                    return response.json().then(data => { throw data; });
                }
                return response.json();
            })
            .then(() => {
                // Remove the element from the gallery
                if (wrapper && wrapper.parentNode) {
                    wrapper.parentNode.removeChild(wrapper);
                }
                // If modal is open for this image, close it
                if (modal.classList.contains('open') && modalImg.src.endsWith(`${imageId}`)) {
                    closeModal();
                }
            })
            .catch(err => {
                const msg = err && err.error ? err.error : 'Could not delete image.';
                alert(msg);
            });
    }
});