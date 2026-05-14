import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Search, ChevronLeft, SlidersHorizontal, Palette, X, Check, Download } from 'lucide-react';
import './App.css';

interface IconResult {
  prefix: string;
  name: string;
}

interface ColorVariable {
  id: string;
  name: string;
  hex: string;
  collectionName?: string;
}

interface SizeVariable {
  id: string;
  name: string;
  value: number;
  collectionName?: string;
}

interface BaseVariable {
  id: string;
  name: string;
  collectionName?: string;
  [key: string]: unknown;
}

/** Per-icon customisation state */
interface IconCustomState {
  icon: IconResult;
  svgRaw: string;
  // Material
  weight: number;
  grade: number;
  opticalSize: number;
  color: string;
  // Generic
  genSize: string;
  // Variable selections (display only)
  selColorVar: string | null;
  selSizeVar: string | null;
}

const defaultCustomState = (icon: IconResult): IconCustomState => ({
  icon,
  svgRaw: '',
  weight: 400,
  grade: 0,
  opticalSize: 24,
  color: '#ffffff',
  genSize: '24',
  selColorVar: null,
  selSizeVar: null,
});

const iconKey = (icon: IconResult) => `${icon.prefix}:${icon.name}`;

/* ── Helpers ──────────────────────────────────────── */
const MATERIAL_PREFIXES = [
  'material-symbols',
  'material-symbols-outlined',
  'material-symbols-rounded',
  'material-symbols-sharp',
  'mdi',
  'mdi-light',
  'ic',
];

const isMaterialIcon = (prefix: string) =>
  MATERIAL_PREFIXES.some((p) => prefix.startsWith(p));

const LIBRARY_LABELS: Record<string, string> = {
  'mdi': 'Material Design Icons',
  'mdi-light': 'Material Design Light',
  'material-symbols': 'Material Symbols',
  'material-symbols-outlined': 'Material Symbols Outlined',
  'material-symbols-rounded': 'Material Symbols Rounded',
  'material-symbols-sharp': 'Material Symbols Sharp',
  'ic': 'Google Material (classic)',
  'lucide': 'Lucide',
  'ph': 'Phosphor',
  'tabler': 'Tabler Icons',
  'heroicons': 'Heroicons',
  'ri': 'Remix Icon',
  'bi': 'Bootstrap Icons',
  'carbon': 'Carbon',
  'fa6-solid': 'Font Awesome 6 Solid',
  'fa6-regular': 'Font Awesome 6 Regular',
  'ion': 'Ionicons',
  'octicon': 'Octicons',
  'uil': 'Unicons',
};

const libraryLabel = (prefix: string) =>
  LIBRARY_LABELS[prefix] ?? prefix;

const truncateVarName = (name: string, maxLen = 28): string => {
  if (name.length <= maxLen) return name;
  return '…' + name.slice(-(maxLen - 1));
};

/* ── Tooltip ─────────────────────────────────────── */
const Tooltip = ({ text }: { text: string }) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<'above' | 'below'>('above');
  const handleEnter = useCallback(() => {
    if (!wrapperRef.current) return;
    setPos(wrapperRef.current.getBoundingClientRect().top < 90 ? 'below' : 'above');
  }, []);
  return (
    <div className="tooltip-wrapper" ref={wrapperRef} onMouseEnter={handleEnter}>
      <div className="info-icon">i</div>
      <div className={`tooltip-bubble tooltip-${pos}`}>{text}</div>
    </div>
  );
};

/* ── Variable grouping ───────────────────────────── */
type GroupedVars = Record<string, Record<string, BaseVariable[]>>;
function groupVariablesByCollection(vars: BaseVariable[]): GroupedVars {
  const result: GroupedVars = {};
  for (const v of vars) {
    const collection = v.collectionName || 'Local';
    const parts = v.name.split('/');
    const groupPath = parts.length > 1 ? parts.slice(0, -1).join('/') : '—';
    if (!result[collection]) result[collection] = {};
    if (!result[collection][groupPath]) result[collection][groupPath] = [];
    result[collection][groupPath].push(v);
  }
  return result;
}

/* ── Variable picker ─────────────────────────────── */
const VariablePicker = ({
  label, variables, selectedName, onSelect, renderSwatch,
}: {
  label: string;
  variables: BaseVariable[];
  selectedName: string | null;
  onSelect: (v: BaseVariable) => void;
  renderSwatch?: (v: BaseVariable) => React.ReactNode;
}) => {
  const [open, setOpen] = useState(false);
  const grouped = useMemo(() => groupVariablesByCollection(variables), [variables]);
  if (variables.length === 0) return null;
  const leafName = (name: string) => name.split('/').pop() || name;
  return (
    <div className="var-picker">
      <button className="var-picker-toggle" onClick={() => setOpen(!open)}>
        <Palette size={12} />
        <span>{label}</span>
        {selectedName && (
          <span className="var-selected-badge" title={selectedName}>{truncateVarName(selectedName)}</span>
        )}
      </button>
      {open && (
        <div className="var-picker-list">
          {Object.entries(grouped).map(([collection, groups]) => (
            <div key={collection} className="var-collection">
              <div className="var-collection-header">{collection}</div>
              {Object.entries(groups).map(([groupPath, items]) => (
                <div key={groupPath} className="var-group">
                  {groupPath !== '—' && <div className="var-group-header">{groupPath}</div>}
                  {items.map((v) => (
                    <button key={v.id} className="var-picker-item" onClick={() => { onSelect(v); setOpen(false); }}>
                      {renderSwatch?.(v)}
                      <span className="var-picker-name">{leafName(v.name)}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ── Landing data ─────────────────────────────────── */
const POPULAR_LIBRARIES = [
  { id: 'mdi', label: 'Material Design' },
  { id: 'lucide', label: 'Lucide' },
  { id: 'ph', label: 'Phosphor' },
  { id: 'tabler', label: 'Tabler' },
  { id: 'heroicons', label: 'Heroicons' },
  { id: 'ri', label: 'Remix Icon' },
  { id: 'bi', label: 'Bootstrap' },
  { id: 'carbon', label: 'Carbon' },
];
const SUGGESTED_SEARCHES = [
  { query: 'home', label: '🏠 Home' },
  { query: 'user', label: '👤 User' },
  { query: 'settings', label: '⚙️ Settings' },
  { query: 'search', label: '🔍 Search' },
  { query: 'heart', label: '❤️ Heart' },
  { query: 'star', label: '⭐ Star' },
  { query: 'arrow', label: '➡️ Arrow' },
  { query: 'check', label: '✅ Check' },
  { query: 'mail', label: '✉️ Mail' },
  { query: 'calendar', label: '📅 Calendar' },
];
const LIBRARY_PREVIEW_ICON: Record<string, string> = {
  mdi: 'home', lucide: 'sun', ph: 'lightning', tabler: 'star',
  heroicons: 'bolt', ri: 'home-line', bi: 'house', carbon: 'home',
};

/* ══════════════════════════════════════════════════
 *  APP
 * ══════════════════════════════════════════════════ */
const App = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<IconResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  /* ── Multi-select state ── */
  const [selectedIcons, setSelectedIcons] = useState<IconCustomState[]>([]);
  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const [inCustomizer, setInCustomizer] = useState(false);

  /* ── Figma local variables ── */
  const [colorVars, setColorVars] = useState<ColorVariable[]>([]);
  const [sizeVars, setSizeVars] = useState<SizeVariable[]>([]);

  const selectedKeys = useMemo(
    () => new Set(selectedIcons.map((s) => iconKey(s.icon))),
    [selectedIcons],
  );

  /* ── Request variables from Figma on mount ── */
  useEffect(() => {
    parent.postMessage({ pluginMessage: { type: 'get-color-variables' } }, '*');
    parent.postMessage({ pluginMessage: { type: 'get-size-variables' } }, '*');
    const handler = (event: MessageEvent) => {
      const msg = event.data?.pluginMessage;
      if (!msg) return;
      if (msg.type === 'color-variables') setColorVars(msg.payload);
      if (msg.type === 'size-variables') setSizeVars(msg.payload);
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  /* ── Group results ── */
  const groupedResults = useMemo(() => {
    const groups: Record<string, IconResult[]> = {};
    for (const icon of results) {
      if (!groups[icon.prefix]) groups[icon.prefix] = [];
      groups[icon.prefix].push(icon);
    }
    return groups;
  }, [results]);

  /* ── Search ── */
  const searchIcons = async (searchQuery?: string) => {
    const q = searchQuery ?? query;
    if (!q) return;
    setQuery(q);
    setLoading(true);
    setHasSearched(true);
    try {
      const res = await fetch(`https://api.iconify.design/search?query=${encodeURIComponent(q)}&limit=80`);
      const data = await res.json();
      setResults(data.icons.map((s: string) => { const [prefix, name] = s.split(':'); return { prefix, name }; }));
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const searchByLibrary = async (libraryId: string) => {
    setLoading(true); setHasSearched(true); setQuery(libraryId);
    try {
      const res = await fetch(`https://api.iconify.design/collection?prefix=${libraryId}`);
      const data = await res.json();
      const icons: string[] = (data.uncategorized || []).slice(0, 80);
      if (icons.length === 0 && data.categories) {
        for (const cat of Object.values(data.categories) as string[][]) {
          icons.push(...cat); if (icons.length >= 80) break;
        }
      }
      setResults(icons.slice(0, 80).map((name) => ({ prefix: libraryId, name })));
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const goBackToLanding = () => { setHasSearched(false); setResults([]); setQuery(''); };

  /* ── Toggle icon selection ── */
  const toggleIcon = (icon: IconResult) => {
    const key = iconKey(icon);
    if (selectedKeys.has(key)) {
      const newList = selectedIcons.filter((s) => iconKey(s.icon) !== key);
      setSelectedIcons(newList);
      if (activeTabIdx >= newList.length) setActiveTabIdx(Math.max(0, newList.length - 1));
    } else {
      const newState = defaultCustomState(icon);
      setSelectedIcons([...selectedIcons, newState]);
      setActiveTabIdx(selectedIcons.length); // focus new tab
      // Fetch SVG
      fetch(`https://api.iconify.design/${icon.prefix}/${icon.name}.svg`)
        .then((r) => r.text())
        .then((svg) => {
          setSelectedIcons((prev) =>
            prev.map((s) => (iconKey(s.icon) === key ? { ...s, svgRaw: svg } : s)),
          );
        })
        .catch(console.error);
    }
  };

  const removeTab = (idx: number) => {
    const newList = selectedIcons.filter((_, i) => i !== idx);
    setSelectedIcons(newList);
    if (newList.length === 0) { setInCustomizer(false); setActiveTabIdx(0); return; }
    if (activeTabIdx >= newList.length) setActiveTabIdx(newList.length - 1);
    else if (activeTabIdx > idx) setActiveTabIdx(activeTabIdx - 1);
  };

  /* ── Update active icon's custom state ── */
  const updateActive = (patch: Partial<IconCustomState>) => {
    setSelectedIcons((prev) =>
      prev.map((s, i) => (i === activeTabIdx ? { ...s, ...patch } : s)),
    );
  };

  const active = selectedIcons[activeTabIdx] || null;

  /* ── SVG customisation ── */
  const getCustomizedSvg = (state: IconCustomState): string => {
    if (!state.svgRaw) return '';
    let c = state.svgRaw;
    const isMat = isMaterialIcon(state.icon.prefix);

    if (isMat) {
      c = c.replace(/width="[^"]+"/, `width="${state.opticalSize}"`);
      c = c.replace(/height="[^"]+"/, `height="${state.opticalSize}"`);
      const sw = (state.weight / 100) * 0.5;
      if (c.includes('stroke=')) {
        if (c.includes('stroke-width=')) c = c.replace(/stroke-width="[^"]+"/, `stroke-width="${sw}"`);
        else c = c.replace('<svg ', `<svg stroke-width="${sw}" `);
      }
      if (state.color && state.color !== '#ffffff') {
        c = c.replace('<svg ', `<svg color="${state.color}" `);
        c = c.replace(/stroke="currentColor"/g, `stroke="${state.color}"`);
        c = c.replace(/fill="currentColor"/g, `fill="${state.color}"`);
      }
    } else {
      const size = parseInt(state.genSize) || 24;
      c = c.replace(/width="[^"]+"/, `width="${size}"`);
      c = c.replace(/height="[^"]+"/, `height="${size}"`);
      if (state.color && state.color !== '#ffffff') {
        c = c.replace('<svg ', `<svg color="${state.color}" `);
        c = c.replace(/stroke="currentColor"/g, `stroke="${state.color}"`);
        c = c.replace(/fill="currentColor"/g, `fill="${state.color}"`);
      }
    }
    return c;
  };

  /* ── Import ── */
  const importAllToFigma = () => {
    if (selectedIcons.length === 0) return;
    if (selectedIcons.length === 1) {
      parent.postMessage({
        pluginMessage: {
          type: 'import-svg',
          payload: { svgString: getCustomizedSvg(selectedIcons[0]), name: selectedIcons[0].icon.name },
        },
      }, '*');
    } else {
      const items = selectedIcons.map((s) => ({
        svgString: getCustomizedSvg(s),
        name: s.icon.name,
      }));
      parent.postMessage({ pluginMessage: { type: 'import-svg-batch', payload: items } }, '*');
    }
  };

  /* ═══════════════════════════════════════════════
   *  RENDER: CUSTOMIZER VIEW
   * ═══════════════════════════════════════════════ */
  if (inCustomizer && active) {
    const isMat = isMaterialIcon(active.icon.prefix);
    return (
      <div className="container customizer-view">
        {/* Header */}
        <div className="header">
          <button className="icon-btn" onClick={() => setInCustomizer(false)}>
            <ChevronLeft size={20} />
          </button>
          <div className="header-title">
            <SlidersHorizontal size={16} />
            <span>Customize</span>
            <span className="header-count">{selectedIcons.length} icon{selectedIcons.length > 1 ? 's' : ''}</span>
          </div>
          <span className="header-badge">{isMat ? 'Material' : 'Standard'}</span>
        </div>

        {/* Tab bar */}
        <div className="tab-bar">
          {selectedIcons.map((s, idx) => (
            <div
              key={iconKey(s.icon)}
              className={`tab ${idx === activeTabIdx ? 'tab-active' : ''}`}
              onClick={() => setActiveTabIdx(idx)}
            >
              <img
                src={`https://api.iconify.design/${s.icon.prefix}/${s.icon.name}.svg`}
                alt={s.icon.name}
                className="tab-icon"
              />
              <span className="tab-label">{s.icon.name}</span>
              <button className="tab-close" onClick={(e) => { e.stopPropagation(); removeTab(idx); }}>
                <X size={10} />
              </button>
            </div>
          ))}
        </div>

        {/* Preview */}
        <div className="preview-container">
          <div className="preview-box" dangerouslySetInnerHTML={{ __html: getCustomizedSvg(active) }} />
          <div className="icon-name">{active.icon.name}</div>
          <div className="icon-lib-badge">{libraryLabel(active.icon.prefix)}</div>
        </div>

        {/* Controls */}
        {isMat ? (
          <div className="customizer-controls">
            <div className="control-group">
              <div className="label-with-icon"><span>Weight</span>
                <Tooltip text="Adjusts stroke thickness. 100 = thin, 700 = bold." /></div>
              <input type="range" min="100" max="700" step="100" value={active.weight}
                onChange={(e) => updateActive({ weight: Number(e.target.value) })} />
              <div className="range-labels"><span>100</span><span>700</span></div>
            </div>
            <div className="control-group">
              <div className="label-with-icon"><span>Grade</span>
                <Tooltip text="Fine-tunes visual weight without changing size." /></div>
              <input type="range" min="-25" max="200" step="25" value={active.grade}
                onChange={(e) => updateActive({ grade: Number(e.target.value) })} />
              <div className="range-labels"><span>-25</span><span>200</span></div>
            </div>
            <div className="control-group">
              <div className="label-with-icon"><span>Optical Size</span>
                <Tooltip text="Rendered pixel dimensions of the icon." /></div>
              <input type="range" min="20" max="48" step="1" value={active.opticalSize}
                onChange={(e) => updateActive({ opticalSize: Number(e.target.value) })} />
              <div className="range-labels"><span>20px</span><span>48px</span></div>
              <VariablePicker label="Use size variable" variables={sizeVars as BaseVariable[]}
                selectedName={active.selSizeVar}
                onSelect={(v) => updateActive({ opticalSize: (v as unknown as SizeVariable).value, selSizeVar: v.name })}
                renderSwatch={(v) => <span className="var-size-badge">{(v as unknown as SizeVariable).value}px</span>} />
            </div>
            <div className="divider"></div>
            <div className="control-group">
              <div className="label-with-icon"><span>Icon Color</span>
                <Tooltip text="Color override for stroke and fill." /></div>
              <div className="color-input-wrapper">
                <input type="color" value={active.color} onChange={(e) => updateActive({ color: e.target.value })} className="color-swatch" />
                <input type="text" value={active.color} onChange={(e) => updateActive({ color: e.target.value })} className="color-hex" />
              </div>
              <VariablePicker label="Use color variable" variables={colorVars as BaseVariable[]}
                selectedName={active.selColorVar}
                onSelect={(v) => updateActive({ color: (v as unknown as ColorVariable).hex, selColorVar: v.name })}
                renderSwatch={(v) => <span className="var-color-dot" style={{ background: (v as unknown as ColorVariable).hex }}></span>} />
            </div>
          </div>
        ) : (
          <div className="customizer-controls generic-controls">
            <div className="input-row">
              <div className="label-with-icon"><span>Icon Size</span>
                <Tooltip text="Width and height in pixels." /></div>
              <div className="input-field">
                <input type="number" min="8" max="512" value={active.genSize}
                  onChange={(e) => updateActive({ genSize: e.target.value })} />
                <span className="input-unit">px</span>
              </div>
            </div>
            <VariablePicker label="Use size variable" variables={sizeVars as BaseVariable[]}
              selectedName={active.selSizeVar}
              onSelect={(v) => updateActive({ genSize: String((v as unknown as SizeVariable).value), selSizeVar: v.name })}
              renderSwatch={(v) => <span className="var-size-badge">{(v as unknown as SizeVariable).value}px</span>} />
            <div className="input-row">
              <div className="label-with-icon"><span>Icon Color</span>
                <Tooltip text="Color override for stroke and fill." /></div>
              <div className="color-input-wrapper">
                <input type="color" value={active.color} onChange={(e) => updateActive({ color: e.target.value })} className="color-swatch" />
                <input type="text" value={active.color} onChange={(e) => updateActive({ color: e.target.value })} className="color-hex" />
              </div>
            </div>
            <VariablePicker label="Use color variable" variables={colorVars as BaseVariable[]}
              selectedName={active.selColorVar}
              onSelect={(v) => updateActive({ color: (v as unknown as ColorVariable).hex, selColorVar: v.name })}
              renderSwatch={(v) => <span className="var-color-dot" style={{ background: (v as unknown as ColorVariable).hex }}></span>} />
          </div>
        )}

        {/* Footer */}
        <div className="footer">
          <button className="primary-btn" onClick={importAllToFigma}>
            <Download size={14} />
            Import {selectedIcons.length > 1 ? `All ${selectedIcons.length} Icons` : 'to Figma'}
          </button>
        </div>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════
   *  RENDER: SEARCH / LANDING VIEW
   * ═══════════════════════════════════════════════ */
  return (
    <div className="container">
      <div className="search-bar">
        {hasSearched && (
          <button className="icon-btn back-btn" onClick={goBackToLanding}>
            <ChevronLeft size={18} />
          </button>
        )}
        <Search size={16} className="search-icon" />
        <input
          type="text"
          placeholder="Search open source icons..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && searchIcons()}
        />
      </div>

      {/* Landing */}
      {!hasSearched && results.length === 0 && (
        <div className="landing">
          <div className="landing-section">
            <div className="landing-section-title">Suggested Icons</div>
            <div className="chip-grid">
              {SUGGESTED_SEARCHES.map((s) => (
                <button key={s.query} className="chip" onClick={() => searchIcons(s.query)}>{s.label}</button>
              ))}
            </div>
          </div>
          <div className="landing-section">
            <div className="landing-section-title">Popular Libraries</div>
            <div className="library-list">
              {POPULAR_LIBRARIES.map((lib) => (
                <button key={lib.id} className="library-card" onClick={() => searchByLibrary(lib.id)}>
                  <img src={`https://api.iconify.design/${lib.id}/${LIBRARY_PREVIEW_ICON[lib.id] || 'home'}.svg`} alt={lib.label} className="library-icon" />
                  <span>{lib.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Grouped results */}
      {(hasSearched || results.length > 0) && (
        <div className="grouped-results">
          {loading ? (
            <div className="loading"><div className="spinner"></div><span>Searching…</span></div>
          ) : results.length === 0 ? (
            <div className="loading">No icons found. Try a different keyword.</div>
          ) : (
            Object.entries(groupedResults).map(([prefix, icons]) => (
              <div key={prefix} className="library-section">
                <div className="library-section-header">
                  <span className="library-section-name">{libraryLabel(prefix)}</span>
                  <span className="library-section-count">{icons.length}</span>
                </div>
                <div className="results-grid">
                  {icons.map((icon, idx) => {
                    const selected = selectedKeys.has(iconKey(icon));
                    return (
                      <div key={idx} className={`icon-card ${selected ? 'icon-card-selected' : ''}`}
                        onClick={() => toggleIcon(icon)}>
                        {selected && <div className="icon-check"><Check size={10} /></div>}
                        <img src={`https://api.iconify.design/${icon.prefix}/${icon.name}.svg`} alt={icon.name} />
                        <div className="icon-card-name">{icon.name}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Floating action bar when icons are selected */}
      {selectedIcons.length > 0 && (
        <div className="selection-bar">
          <span className="selection-count">{selectedIcons.length} selected</span>
          <button className="selection-customize-btn" onClick={() => { setInCustomizer(true); setActiveTabIdx(0); }}>
            <SlidersHorizontal size={14} />
            Customize & Import
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
