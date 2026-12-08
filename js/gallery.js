
// JAZZ IN THE GARDEN - GALLERY LIGHTBOX

const galleryItems = document.querySelectorAll(".gallery-page .gallery-item");
const lightbox = document.getElementById("gallery-lightbox");
const lightboxImage = document.getElementById("gallery-lightbox-image");
const lightboxCaption = document.getElementById("gallery-lightbox-caption");
const closeLightboxButton = document.getElementById("gallery-lightbox-close");

function closeGalleryLightbox() {
    if (!lightbox) return;

    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    lightboxImage.src = "";
    document.body.style.overflow = "";
}

galleryItems.forEach(item => {
    item.addEventListener("click", () => {
        const image = item.querySelector("img");

        if (!image || !lightbox) return;

        lightboxImage.src = image.src;
        lightboxImage.alt = image.alt;
        lightboxCaption.textContent = item.dataset.caption || image.alt;

        lightbox.classList.add("is-open");
        lightbox.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";

        closeLightboxButton.focus();
    });
});

if (closeLightboxButton) {
    closeLightboxButton.addEventListener("click", closeGalleryLightbox);
}

if (lightbox) {
    lightbox.addEventListener("click", event => {
        if (event.target === lightbox) {
            closeGalleryLightbox();
        }
    });
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && lightbox?.classList.contains("is-open")) {
        closeGalleryLightbox();
    }
});
