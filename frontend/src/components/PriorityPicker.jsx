import { PRIORITIES } from './ui';

export default function PriorityPicker({ taskPriority, onChange }) {
  return (
    <div className="flex flex-wrap gap-2" data-purpose="priority-picker">
      {Object.entries(PRIORITIES).map(([key, { label, badge }]) => (
        <button type="button" key={key} onClick={() => onChange(key)}
          className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${badge} ${taskPriority === key ? 'border-current' : 'border-transparent opacity-60 hover:opacity-100'}`}>{label}</button>
      ))}
    </div>
  );
}
