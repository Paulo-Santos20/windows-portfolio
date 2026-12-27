import React, { useState, useEffect, useCallback } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { useOSStore } from './store/useOSStore';
import { BootSequence } from './components/os/BootSequence';
import { Desktop } from './components/os/Desktop';
import { Taskbar } from './components/os/Taskbar';
import { WindowFrame } from './components/os/WindowFrame';
import { WindowErrorBoundary } from './components/os/WindowErrorBoundary';
import { AltTabSwitcher } from './components/os/AltTabSwitcher';
import { ContextMenu } from './components/os/ContextMenu';

const BREAKPOINTS = {
  phone: window.matchMedia('(max-width: 639px)'),
  tablet: window.matchMedia('(min-width: 640px) and (max-width: 1023px)'),
  desktop: window.matchMedia('(min-width: 1024px)'),
};

const getBreakpoint = () => {
  if (BREAKPOINTS.phone.matches) return 'phone';
  if (BREAKPOINTS.tablet.matches) return 'tablet';
  return 'desktop';
};

const initialBreakpoint = getBreakpoint();
if (useOSStore.getState().breakpoint !== initialBreakpoint) {
  useOSStore.setState({ breakpoint: initialBreakpoint });
}

const App = () => {
  const { wallpaper, bootStatus, windows, cursorType, displaySettings, theme, setBreakpoint, focusWindow } = useOSStore();
  
  const [isMobile, setIsMobile] = useState(initialBreakpoint !== 'desktop' || 'ontouchstart' in window);

  const updateBreakpoint = useCallback(() => {
    const bp = getBreakpoint();
    setBreakpoint(bp);
    setIsMobile(bp !== 'desktop');
  }, [setBreakpoint]);

  useEffect(() => {
    const handleChange = () => updateBreakpoint();
    const queries = Object.values(BREAKPOINTS);
    queries.forEach(mq => mq.addEventListener('change', handleChange));
    return () => queries.forEach(mq => mq.removeEventListener('change', handleChange));
  }, [updateBreakpoint]);

  const getFontSize = () => {
      switch(displaySettings.fontSize) {
          case 'small': return '10px';
          case 'large': return '14px';
          default: return '12px';
      }
  };

  const getCursorStyle = () => {
      switch (cursorType) {
          case 'pointer': return 'pointer';
          case 'crosshair': return 'crosshair';
          case 'text': return 'text';
          case 'wait': return 'wait';
          default: return 'default';
      }
  };

  return (
    <div 
      className={`h-screen w-screen overflow-hidden relative select-none font-tahoma bg-black ${theme === 'win7' ? 'theme-win7' : 'theme-winxp'}`}
      style={{ cursor: getCursorStyle() }}
    >
      <BootSequence />

      {bootStatus === 'desktop' && (
        <div 
            className="w-full h-full relative"
            style={{ fontSize: getFontSize() }}
        >
          <div 
            className="absolute inset-0 bg-cover bg-center z-0"
            style={{ backgroundImage: `url(${wallpaper})` }}
            onError={(e) => { e.target.style.backgroundImage = 'linear-gradient(135deg, #3a6ea5, #1a3a5a)'; }}
          />

          <Desktop isMobile={isMobile} />

          {windows.map((win) => (
            <WindowFrame
              key={win.id}
              id={win.id}
              title={win.title}
              icon={win.icon}
              zIndex={win.zIndex}
              isMinimized={win.isMinimized}
              isMaximized={win.isMaximized}
              isSkin={win.isSkin}
              initialWidth={win.initialWidth}
              initialHeight={win.initialHeight}
              hasMenuBar={win.hasMenuBar}
              resizable={win.resizable}
              isMobile={isMobile}
            >
              <WindowErrorBoundary>
                {win.component || (
                  <div className="flex-1 flex items-center justify-center bg-[#ece9d8] text-gray-500 text-xs font-tahoma">
                    Application not available
                  </div>
                )}
              </WindowErrorBoundary>
            </WindowFrame>
          ))}

          <Taskbar isMobile={isMobile} />

          <ContextMenu />

          <AltTabSwitcher windows={windows} onSelect={focusWindow} />
        </div>
      )}
      <Analytics />
    </div>
  );
};

export default App;