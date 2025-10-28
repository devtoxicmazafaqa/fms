import React from 'react';

export default function TopBar({ onConfig, onLogo }: { onConfig: () => void; onLogo: () => void }) {
  return (
    <div className="topbar">
      <div className="logo" onClick={onLogo}>FactoryTrack</div>
      <div className="spacer" />
      <button onClick={onConfig}>Config</button>
    </div>
  );
}
