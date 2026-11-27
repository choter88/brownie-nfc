/**
 * A camera button for one photo. public/photo.js shrinks the picture, uploads it, and puts the
 * photo's id in the hidden field, so the form itself only ever sends ids.
 */
export function PhotoInput(props: { name: string; label: string; value?: string }) {
  return (
    <div class="photo">
      <label>
        {props.label}
        <input type="file" accept="image/*" capture="environment" data-photo={props.name} />
      </label>
      <input type="hidden" name={props.name} value={props.value ?? ""} />
      <p id={`${props.name}-status`} class="hint" aria-live="polite"></p>
      <img
        id={`${props.name}-preview`}
        class="preview"
        alt=""
        src={props.value ? `/photo/${props.value}` : undefined}
        hidden={!props.value}
      />
    </div>
  );
}
