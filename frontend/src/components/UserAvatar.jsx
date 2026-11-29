const COLORS = ['bg-rose-400', 'bg-amber-500', 'bg-cyan-500', 'bg-teal-500', 'bg-pink-500', 'bg-indigo-500'];

export default function UserAvatar({ user, size = 'w-8 h-8', ring = true }) {
  const name = user?.username || '?';
  const colorIndex = (user?.userId ?? user?.id ?? 0) % COLORS.length;
  return (
    <div title={name} className={`${size} rounded-full ${ring ? 'ring-2 ring-white' : ''} ${COLORS[colorIndex]} flex items-center justify-center text-white text-[11px] font-bold shadow-sm shrink-0`}>
      {name.slice(0, 2).toUpperCase()}
    </div>
  );
}