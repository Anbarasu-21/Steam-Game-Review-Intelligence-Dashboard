import { useState } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import './index.css';

import Navbar          from './components/Navbar';
import GameSearch      from './components/GameSearch';
import GameSelector    from './components/GameSelector';
import Dashboard       from './components/Dashboard';
import Analytics       from './components/Analytics';
import ReviewsList     from './components/ReviewsList';

const TABS = [
  { id: 'scraper',   label: '🚀 Scraper / Search',   icon: '🚀' },
  { id: 'dashboard', label: '📊 Dashboard',          icon: '📊' },
  { id: 'analytics', label: '📈 Analytics',          icon: '📈' },
  { id: 'reviews',   label: '📝 Review Explorer',    icon: '📝' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('scraper');
  const [selectedGame, setSelectedGame] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleGameAdded = (game) => {
    setRefreshKey(k => k + 1); // Triggers GameSelector refresh
  };

  const handleSelectGame = (game) => {
    setSelectedGame(game);
    if (game) setActiveTab('dashboard');
  };

  return (
    <>
      <Navbar
        selectedGame={selectedGame}
        onClearGame={() => setSelectedGame(null)}
      />

      <main className="main-content animate-in">
        {/* Game Selector Pills */}
        <GameSelector
          key={refreshKey}
          selectedGame={selectedGame}
          onSelectGame={handleSelectGame}
        />

        {/* Tab Navigation */}
        <div className="tabs-nav" style={{ marginBottom: '1.75rem' }}>
          {TABS.map(tab => (
            <button
              key={tab.id}
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              id={`tab-${tab.id}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'scraper' && (
          <GameSearch
            onGameAdded={handleGameAdded}
            onSelectGame={handleSelectGame}
          />
        )}
        {activeTab === 'dashboard' && <Dashboard selectedGame={selectedGame} />}
        {activeTab === 'analytics' && <Analytics selectedGame={selectedGame} />}
        {activeTab === 'reviews'   && <ReviewsList selectedGame={selectedGame} />}
      </main>
    </>
  );
}
