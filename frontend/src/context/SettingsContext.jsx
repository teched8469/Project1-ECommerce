import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api.js';

const SettingsContext = createContext(null);
export const useSettings = () => useContext(SettingsContext);

// Business name, contact details, etc. – loaded once for the whole site.
export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState({ businessName: 'Online Store' });
  const reload = useCallback(() => api.get('/settings').then((r) => setSettings(r.data.settings)).catch(() => { }), []);
  useEffect(() => { reload(); }, [reload]);
  useEffect(() => { document.title = settings.businessName; }, [settings.businessName]);
  return <SettingsContext.Provider value={{ settings, reloadSettings: reload }}>{children}</SettingsContext.Provider>;
}
