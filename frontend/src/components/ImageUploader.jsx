import { useEffect, useMemo } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { imgUrl } from '../utils/format.js';

// existing: [{id,url}] already saved; files: File[] newly chosen. Parent owns the state.
export default function ImageUploader({ existing = [], removedIds = [], files, onFiles, onRemoveExisting, multiple = true, max = 8 }) {
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);
  const kept = existing.filter((e) => !removedIds.includes(e.id));

  const pick = (e) => {
    const chosen = Array.from(e.target.files || []);
    e.target.value = '';
    onFiles(multiple ? [...files, ...chosen].slice(0, max - kept.length) : chosen.slice(0, 1));
  };
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {kept.map((im) => (
          <div key={im.id} className="relative h-24 w-24 overflow-hidden rounded-xl border border-slate-200">
            <img src={imgUrl(im.url)} alt="" className="h-full w-full object-cover" />
            <button type="button" onClick={() => onRemoveExisting(im.id)} className="absolute right-1 top-1 rounded-full bg-white/90 p-1 shadow" aria-label="Remove image"><X className="h-3.5 w-3.5" /></button>
          </div>
        ))}
        {previews.map((src, i) => (
          <div key={src} className="relative h-24 w-24 overflow-hidden rounded-xl border-2 border-brand-200">
            <img src={src} alt="" className="h-full w-full object-cover" />
            <button type="button" onClick={() => onFiles(files.filter((_, j) => j !== i))} className="absolute right-1 top-1 rounded-full bg-white/90 p-1 shadow" aria-label="Remove image"><X className="h-3.5 w-3.5" /></button>
          </div>
        ))}
        {(multiple ? kept.length + files.length < max : kept.length + files.length < 1) && (
          <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 text-xs text-slate-500 hover:border-brand-500 hover:text-brand-700">
            <ImagePlus className="mb-1 h-5 w-5" />Add<input type="file" accept="image/jpeg,image/png,image/webp" multiple={multiple} className="hidden" onChange={pick} />
          </label>
        )}
      </div>
      <p className="mt-2 text-xs text-slate-500">JPG, PNG or WebP, up to 5 MB each.</p>
    </div>
  );
}
