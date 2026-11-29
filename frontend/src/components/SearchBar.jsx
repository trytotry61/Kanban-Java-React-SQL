export default function SearchBar({ searchQuery, onSearchChange, placeholder = 'Search everything' }) {
  return (
    <div className="relative w-full sm:w-72" data-purpose="search-box">
      <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
        <i className="fa-solid fa-magnifying-glass text-xs"></i>
      </span>
      <input value={searchQuery} onChange={(e) => onSearchChange(e.target.value)} type="text" placeholder={placeholder}
        className="w-full pl-9 pr-4 py-1.5 text-xs bg-slate-100/80 border-transparent rounded-full focus:bg-white focus:border-pink-300 focus:ring-2 focus:ring-pink-200 transition-all placeholder:text-slate-400 font-medium" />
    </div>
  );
}
