import { FormEvent, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { EventSearchParams } from '../types/api';

interface SearchBarProps {
  onSearch: (params: EventSearchParams) => void;
  onReset: () => void;
  loading?: boolean;
}

const CATEGORIES = ['', 'concert', 'conference', 'sports', 'theatre'];

export function SearchBar({ onSearch, onReset, loading = false }: SearchBarProps) {
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSearch({
      name: name.trim() || undefined,
      venue: venue.trim() || undefined,
      category: category || undefined,
      startDate: startDate ? new Date(`${startDate}T00:00:00`).toISOString() : undefined,
      endDate: endDate ? new Date(`${endDate}T23:59:59`).toISOString() : undefined,
      minPrice: minPrice || undefined,
      maxPrice: maxPrice || undefined,
    });
  }

  function handleReset() {
    setName('');
    setVenue('');
    setCategory('');
    setStartDate('');
    setEndDate('');
    setMinPrice('');
    setMaxPrice('');
    onReset();
  }

  const inputClass =
    'w-full rounded-lg border border-slate-700/80 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500';

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-lg sm:p-5"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="search-name" className="mb-1 block text-xs font-medium text-slate-400">
            Event Name
          </label>
          <input
            id="search-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Search event name..."
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="search-venue" className="mb-1 block text-xs font-medium text-slate-400">
            Venue
          </label>
          <input
            id="search-venue"
            type="text"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="City or arena..."
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="search-category" className="mb-1 block text-xs font-medium text-slate-400">
            Category
          </label>
          <select
            id="search-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={inputClass}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat || 'all'} value={cat}>
                {cat ? cat.charAt(0).toUpperCase() + cat.slice(1) : 'All Categories'}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="search-min-price" className="mb-1 block text-xs font-medium text-slate-400">
              Min Price
            </label>
            <input
              id="search-min-price"
              type="number"
              min="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="₹0"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="search-max-price" className="mb-1 block text-xs font-medium text-slate-400">
              Max Price
            </label>
            <input
              id="search-max-price"
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="₹5000"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="search-start-date" className="mb-1 block text-xs font-medium text-slate-400">
            From Date
          </label>
          <input
            id="search-start-date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="search-end-date" className="mb-1 block text-xs font-medium text-slate-400">
            To Date
          </label>
          <input
            id="search-end-date"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="flex items-end gap-2 sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            Search Events
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
        </div>
      </div>
    </form>
  );
}
