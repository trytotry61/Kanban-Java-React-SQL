import { TAGS } from './ui';

export default function TagPicker({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2" data-purpose="tag-picker">
      {Object.keys(TAGS).map((t) => (
        <button type="button" key={t} onClick={() => onChange(value === t ? '' : t)}
          className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${TAGS[t]} ${value === t ? 'border-current' : 'border-transparent opacity-60 hover:opacity-100'}`}>{t}</button>
      ))}
    </div>
  );
}
