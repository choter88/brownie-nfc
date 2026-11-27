// Takes a photo on the phone, shrinks it and uploads it (spec sections 4.1 and 11).
// Redrawing the picture as a new JPEG also removes embedded data such as the GPS location.
// Choosing a photo clears the previous one first, so a failed retry never leaves an old photo in the form.
//
// Markup it expects, for a hidden field named unit_photo_id:
//   <input type="file" accept="image/*" capture="environment" data-photo="unit_photo_id">
//   <input type="hidden" name="unit_photo_id">
//   <p id="unit_photo_id-status"></p>  <img id="unit_photo_id-preview" hidden>

const MAX_SIDE = 1600;
const MAX_BYTES = 2 * 1024 * 1024;
const TOO_LARGE = "That photo is too large.";

async function shrink(file) {
  // Older Safari does not accept the orientation option, so fall back to a plain decode.
  const image = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => createImageBitmap(file));
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.85, 0.7, 0.5]) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= MAX_BYTES) return blob;
  }
  throw new Error(TOO_LARGE);
}

for (const input of document.querySelectorAll("input[data-photo]")) {
  const name = input.dataset.photo;
  const hidden = input.form.elements.namedItem(name);
  const status = document.getElementById(`${name}-status`);
  const preview = document.getElementById(`${name}-preview`);
  const submit = input.form.querySelector('button[type="submit"]');

  input.addEventListener("change", async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    hidden.value = "";
    preview.hidden = true;
    preview.removeAttribute("src");
    status.textContent = "Adding the photo...";
    submit.disabled = true;
    try {
      let body;
      try {
        body = await shrink(file);
      } catch (error) {
        throw new Error(error.message === TOO_LARGE ? TOO_LARGE : "That photo could not be read.");
      }
      let res;
      try {
        res = await fetch("/photos", { method: "POST", headers: { "content-type": "image/jpeg" }, body });
      } catch {
        throw new Error("The photo did not upload. Check the connection.");
      }
      const reply = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(reply.error || "The photo did not upload.");
      hidden.value = reply.id;
      preview.src = `/photo/${reply.id}`;
      preview.hidden = false;
      status.textContent = "Photo added.";
    } catch (error) {
      // The rest of the form is untouched. Choosing the photo again retries (spec section 12).
      input.value = "";
      status.textContent = `${error.message} Choose the photo again to retry.`;
    } finally {
      submit.disabled = false;
    }
  });
}
