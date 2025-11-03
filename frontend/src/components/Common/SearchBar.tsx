import React, { useState, useRef, useEffect } from 'react';

interface SearchBarProps {
  placeholder?: string;
  onSearch: (query: string) => void;
  debounceMs?: number;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  placeholder = 'Search...',
  onSearch,
  debounceMs = 300,
}) => {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<NodeJS.Timeout>();

  // Load recent searches from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('recentSearches');
    if (stored) {
      try {
        setRecentSearches(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to parse recent searches');
      }
    }
  }, []);

  // Debounced search
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      if (query.trim()) {
        onSearch(query.trim());
      }
    }, debounceMs);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [query, onSearch, debounceMs]);

  // Generate suggestions based on query
  useEffect(() => {
    if (query.trim().length > 0) {
      const mockSuggestions = [
        'Highway 101 congestion',
        'Downtown traffic incidents',
        'Bridge sensor status',
        'Morning peak hours',
        'Weather impact analysis',
        'IoT device maintenance',
        'Traffic prediction accuracy',
      ].filter(suggestion =>
        suggestion.toLowerCase().includes(query.toLowerCase())
      );
      setSuggestions(mockSuggestions);
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  }, [query]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      addToRecentSearches(query.trim());
      onSearch(query.trim());
      setShowSuggestions(false);
      inputRef.current?.blur();
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setQuery(suggestion);
    addToRecentSearches(suggestion);
    onSearch(suggestion);
    setShowSuggestions(false);
    inputRef.current?.blur();
  };

  const handleRecentSearchClick = (search: string) => {
    setQuery(search);
    onSearch(search);
    setShowSuggestions(false);
    inputRef.current?.blur();
  };

  const addToRecentSearches = (search: string) => {
    const updated = [search, ...recentSearches.filter(s => s !== search)].slice(0, 10);
    setRecentSearches(updated);
    localStorage.setItem('recentSearches', JSON.stringify(updated));
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem('recentSearches');
  };

  const clearQuery = () => {
    setQuery('');
    setShowSuggestions(false);
  };

  return (
    <div className="search-bar-container">
      <form onSubmit={handleSubmit} className="search-form">
        <div className={`search-input-wrapper ${isFocused ? 'focused' : ''}`}>
          <span className="search-icon">🔍</span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={handleInputChange}
            onFocus={() => {
              setIsFocused(true);
              if (query.trim() === '' && recentSearches.length > 0) {
                setShowSuggestions(true);
              }
            }}
            onBlur={() => setIsFocused(false)}
            placeholder={placeholder}
            className="search-input"
          />
          {query && (
            <button
              type="button"
              onClick={clearQuery}
              className="clear-btn"
              title="Clear search"
            >
              ✕
            </button>
          )}
        </div>
        <button type="submit" className="search-btn">
          Search
        </button>
      </form>

      {/* Suggestions Dropdown */}
      {showSuggestions && (
        <div className="search-dropdown">
          {/* Suggestions */}
          {query.trim() && suggestions.length > 0 && (
            <div className="suggestions-section">
              <div className="section-header">Suggestions</div>
              {suggestions.map((suggestion, index) => (
                <button
                  key={`suggestion-${index}`}
                  className="dropdown-item suggestion"
                  onClick={() => handleSuggestionClick(suggestion)}
                >
                  <span className="item-icon">💡</span>
                  <span className="item-text">{suggestion}</span>
                </button>
              ))}
            </div>
          )}

          {/* Recent Searches */}
          {recentSearches.length > 0 && (
            <div className="recent-searches-section">
              <div className="section-header">
                Recent Searches
                <button
                  className="clear-recent-btn"
                  onClick={clearRecentSearches}
                  title="Clear recent searches"
                >
                  Clear
                </button>
              </div>
              {recentSearches.map((search, index) => (
                <button
                  key={`recent-${index}`}
                  className="dropdown-item recent"
                  onClick={() => handleRecentSearchClick(search)}
                >
                  <span className="item-icon">🕒</span>
                  <span className="item-text">{search}</span>
                </button>
              ))}
            </div>
          )}

          {/* Quick Actions */}
          <div className="quick-actions-section">
            <div className="section-header">Quick Actions</div>
            <button
              className="dropdown-item action"
              onClick={() => {
                setQuery('incidents today');
                onSearch('incidents today');
                setShowSuggestions(false);
              }}
            >
              <span className="item-icon">🚨</span>
              <span className="item-text">View today's incidents</span>
            </button>
            <button
              className="dropdown-item action"
              onClick={() => {
                setQuery('traffic heatmap');
                onSearch('traffic heatmap');
                setShowSuggestions(false);
              }}
            >
              <span className="item-icon">🗺️</span>
              <span className="item-text">Show traffic heatmap</span>
            </button>
            <button
              className="dropdown-item action"
              onClick={() => {
                setQuery('system status');
                onSearch('system status');
                setShowSuggestions(false);
              }}
            >
              <span className="item-icon">⚙️</span>
              <span className="item-text">Check system status</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
