import React, { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, RotateCw, Home, Lock, Star, Globe, ExternalLink } from 'lucide-react';
import { clsx } from 'clsx';

const sanitizeReaderHtml = (html, url) => {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script, iframe, object, embed, link[rel="modulepreload"], link[as="script"], meta[http-equiv="Content-Security-Policy"], meta[http-equiv="refresh"]').forEach((el) => el.remove());
  doc.querySelectorAll('*').forEach((el) => {
    [...el.attributes].forEach((attr) => {
      if (/^on/i.test(attr.name) || /^\s*javascript:/i.test(attr.value)) el.removeAttribute(attr.name);
    });
  });
  doc.querySelectorAll('a[href]').forEach((a) => {
    a.setAttribute('target', '_blank');
    a.setAttribute('rel', 'noopener noreferrer');
  });
  const base = doc.createElement('base');
  base.href = url;
  doc.head.prepend(base);
  return `<!DOCTYPE html>${doc.documentElement.outerHTML}`;
};

const readPage = async (url, signal) => {
  const res = await fetch(`https://r.jina.ai/${url}`, {
    headers: { 'x-return-format': 'html' },
    signal,
  });
  if (!res.ok) throw new Error('reader failed');
  return sanitizeReaderHtml(await res.text(), url);
};

export const Browser = ({ initialUrl }) => {
  const HOME_PAGE = initialUrl || 'https://www.google.com/webhp?igu=1';

  const [currentUrl, setCurrentUrl] = useState(HOME_PAGE);
  const [inputValue, setInputValue] = useState('');
  const [history, setHistory] = useState([HOME_PAGE]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [iframeError, setIframeError] = useState(false);
  const [readerHtml, setReaderHtml] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setInputValue(currentUrl);
  }, [currentUrl]);

  useEffect(() => {
    const controller = new AbortController();
    let safetyTimer;

    const load = async () => {
      setIsLoading(true);
      setIframeError(false);
      setReaderHtml(null);
      try {
        let blocked = false;
        try {
          const check = await fetch(`/api/frame-check?url=${encodeURIComponent(currentUrl)}`, { signal: controller.signal });
          if (check.ok) blocked = (await check.json()).blocked;
        } catch (err) {
          if (err.name === 'AbortError') throw err;
        }

        if (blocked) {
          const html = await readPage(currentUrl, controller.signal);
          if (controller.signal.aborted) return;
          setReaderHtml(html);
          setIsLoading(false);
        } else {
          // Some embeddable pages never fire iframe load (e.g. persistent requests), so stop the spinner anyway.
          safetyTimer = setTimeout(() => setIsLoading(false), 8000);
        }
      } catch {
        if (controller.signal.aborted) return;
        setIframeError(true);
        setIsLoading(false);
      }
    };

    load();
    return () => {
      controller.abort();
      clearTimeout(safetyTimer);
    };
  }, [currentUrl, reloadKey]);

  const navigateTo = (url) => {
    if (url === currentUrl) {
      setReloadKey((k) => k + 1);
      return;
    }
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(url);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    setCurrentUrl(url);
  };

  const handleNavigate = (e) => {
    e.preventDefault();
    let target = inputValue.trim();
    if (!target) return;
    let finalUrl = '';
    if (!target.includes('.') && !target.includes('://')) {
      finalUrl = `https://www.google.com/search?igu=1&q=${encodeURIComponent(target)}`;
    } else {
      if (!target.startsWith('http')) {
        finalUrl = `https://${target}`;
      } else {
        finalUrl = target;
      }
    }
    navigateTo(finalUrl);
  };

  const handleBack = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setCurrentUrl(history[newIndex]);
    }
  };

  const handleForward = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setCurrentUrl(history[newIndex]);
    }
  };

  const handleRefresh = () => {
    setReloadKey((k) => k + 1);
  };

  const handleHome = () => {
    navigateTo(HOME_PAGE);
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#f0f2f5] font-sans">
      <div className="flex flex-col border-b border-slate-300 shadow-sm bg-slate-100">
        <div className="flex items-center gap-2 p-2">
          <div className="flex items-center gap-1">
            <button
              onClick={handleBack}
              disabled={historyIndex === 0}
              className="p-1.5 rounded-full hover:bg-slate-300 disabled:opacity-30 disabled:hover:bg-transparent transition-colors text-slate-700"
              title="Voltar"
            >
              <ArrowLeft size={16} />
            </button>
            <button
              onClick={handleForward}
              disabled={historyIndex === history.length - 1}
              className="p-1.5 rounded-full hover:bg-slate-300 disabled:opacity-30 disabled:hover:bg-transparent transition-colors text-slate-700"
              title="Avançar"
            >
              <ArrowRight size={16} />
            </button>
            <button
              onClick={handleRefresh}
              className="p-1.5 rounded-full hover:bg-slate-300 transition-colors text-slate-700"
              title="Recarregar"
            >
              <RotateCw size={14} className={clsx(isLoading && "animate-spin")} />
            </button>
            <button
              onClick={handleHome}
              className="p-1.5 rounded-full hover:bg-slate-300 transition-colors text-slate-700"
              title="Página Inicial"
            >
              <Home size={16} />
            </button>
          </div>

          <form onSubmit={handleNavigate} className="flex-1 relative group">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
               {currentUrl.includes('https') ? <Lock size={12} className="text-green-600" /> : <Globe size={12} />}
            </div>
            <input
              type="text"
              className="w-full bg-white border border-slate-300 rounded-[3px] py-1 pl-8 pr-8 text-sm text-slate-700 outline-none focus:border-blue-400 focus:shadow-[0_0_0_2px_rgba(59,130,246,0.1)] transition-all shadow-inner h-8 font-sans"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onFocus={(e) => e.target.select()}
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2">
                <Star size={14} className="text-yellow-400 fill-yellow-400 cursor-pointer hover:scale-110 transition-transform" />
            </div>
          </form>
        </div>
      </div>

      <div className="flex-1 relative bg-white w-full h-full overflow-hidden">
        {isLoading && (
            <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-10">
                <div className="flex flex-col items-center gap-2">
                    <div className="w-6 h-6 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
                </div>
            </div>
        )}

        {iframeError ? (
          <div className="absolute inset-0 bg-[#ece9d8] flex flex-col items-center justify-center p-8 font-tahoma">
            <div className="w-20 h-20 mb-4 flex items-center justify-center">
              <svg viewBox="0 0 80 80" className="w-full h-full">
                <circle cx="40" cy="40" r="38" fill="none" stroke="#003399" strokeWidth="3" />
                <path d="M25 25 L55 55 M55 25 L25 55" stroke="#003399" strokeWidth="4" strokeLinecap="round" />
              </svg>
            </div>
            <h2 className="text-[#003399] text-lg font-bold mb-2" style={{ fontFamily: 'Tahoma, sans-serif' }}>
              Internet Explorer cannot display the webpage
            </h2>
            <p className="text-gray-700 text-sm mb-1 text-center max-w-md" style={{ fontFamily: 'Tahoma, sans-serif' }}>
              This page could not be loaded right now.
            </p>
            <p className="text-gray-500 text-xs mb-6 text-center max-w-md" style={{ fontFamily: 'Tahoma, sans-serif' }}>
              The site may be offline or refusing embedded connections.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => window.open(currentUrl, '_blank')}
                className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-b from-[#87b3ff] to-[#1647b3] text-white text-sm border border-[#003399] rounded-[3px] cursor-pointer hover:brightness-110 shadow-md font-tahoma"
              >
                <ExternalLink size={14} />
                <span>Open in new tab</span>
              </button>
              <button
                onClick={handleRefresh}
                className="px-4 py-2 bg-gradient-to-b from-[#fff] to-[#ccc] text-gray-800 text-sm border border-gray-400 rounded-[3px] cursor-pointer hover:brightness-110 shadow-sm font-tahoma"
              >
                Try again
              </button>
            </div>
          </div>
        ) : readerHtml ? (
          <iframe
              title="Browser"
              srcDoc={readerHtml}
              sandbox="allow-popups allow-popups-to-escape-sandbox"
              className="w-full h-full border-none"
          />
        ) : (
          <iframe
              key={`${currentUrl}-${reloadKey}`}
              src={currentUrl}
              title="Browser"
              className="w-full h-full border-none"
              sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-presentation"
              onLoad={() => setIsLoading(false)}
          />
        )}

        <div className="absolute bottom-0 right-0 bg-white/90 px-2 py-0.5 text-[9px] text-slate-400 pointer-events-none rounded-tl" style={{ fontFamily: 'Tahoma, sans-serif' }}>
            Powered by React OS
        </div>
      </div>
    </div>
  );
};
