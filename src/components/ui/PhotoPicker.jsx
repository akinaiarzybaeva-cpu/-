import { useEffect, useRef } from 'react';
import { ImagePlus, X } from 'lucide-react';
import Button from './Button.jsx';

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PHOTO_MAX_MB = 5;

/** Миниатюра файла: object URL создаётся и освобождается в одном эффекте. */
function Thumb({ file }) {
  const img = useRef(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    img.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <img ref={img} alt="" className="aspect-square w-full rounded-xl bg-surface object-cover" />;
}

/**
 * Выбор нескольких фото с превью. Тип и размер проверяются здесь для удобства,
 * сервер проверяет их ещё раз (тип — по содержимому файла).
 */
export default function PhotoPicker({ label = 'Фотографии', files, onChange, max = 6, error, onError, hint }) {
  const input = useRef(null);

  function add(e) {
    const picked = [...(e.target.files ?? [])];
    e.target.value = '';
    const bad = picked.find((f) => !PHOTO_TYPES.includes(f.type) || f.size > PHOTO_MAX_MB * 1024 * 1024);
    if (bad) return onError?.(`«${bad.name}»: нужен JPG, PNG или WebP до ${PHOTO_MAX_MB} МБ`);
    if (files.length + picked.length > max) onError?.(`Можно добавить не больше ${max} фото — лишние не добавлены`);
    else onError?.(null);
    onChange([...files, ...picked].slice(0, max));
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold text-navy">
        {label} ({files.length}/{max})
      </p>
      {hint && <p className="mb-2 text-sm text-ink/55">{hint}</p>}
      {files.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {files.map((f, i) => (
            <div key={`${f.name}-${f.size}-${f.lastModified}-${i}`} className="relative">
              <Thumb file={f} />
              <button
                type="button"
                onClick={() => onChange(files.filter((_, j) => j !== i))}
                aria-label="Убрать фото"
                className="absolute top-1 right-1 rounded-lg bg-navy/70 p-1 text-white hover:bg-navy"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
      <input ref={input} type="file" multiple accept={PHOTO_TYPES.join(',')} className="hidden" onChange={add} />
      {files.length < max && (
        <Button variant="outline-dark" size="sm" className="mt-2" onClick={() => input.current.click()}>
          <ImagePlus size={16} /> Добавить фото
        </Button>
      )}
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </div>
  );
}
