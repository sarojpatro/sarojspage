import WeatherWidget from './components/WeatherWidget';
import StockMarket from './components/StockMarket';
import CppTips from './components/CppTips';
import DawnNews from './components/DawnNews';
import TheHindu from './components/TheHindu';
import LeetCodePOTD from './components/LeetCodePOTD';
import './index.css';

function App() {
  return (
    <div className="app">
      <header className="app-header">
        <div className="header-inner">
          <h1 className="site-title">Saroj's Page</h1>
          <p className="site-subtitle">Weather · Markets · News · C++ · All in one place</p>
        </div>
      </header>

      <main className="dashboard">
        <LeetCodePOTD />
        <TheHindu />
        <DawnNews />
        <CppTips />
        <WeatherWidget />
        <StockMarket />
      </main>

      <footer className="app-footer">
        Built with React + Vite &nbsp;·&nbsp; {new Date().getFullYear()}
      </footer>
    </div>
  );
}

export default App;
