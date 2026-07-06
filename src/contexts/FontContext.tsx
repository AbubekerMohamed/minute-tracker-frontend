import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type FontFamily = 'Inter' | 'Lato' | 'Merriweather' | 'Noto Serif Ethiopic';
type FontSize = 'small' | 'medium' | 'large';

interface FontContextType {
  fontFamily: FontFamily;
  fontSize: FontSize;
  setFontFamily: (font: FontFamily) => void;
  setFontSize: (size: FontSize) => void;
}

const FontContext = createContext<FontContextType | undefined>(undefined);

const FONT_SIZE_MAP = {
  small: {
    base: '14px',
    sm: '12px',
    lg: '16px',
    xl: '18px',
    '2xl': '20px',
    '3xl': '24px',
  },
  medium: {
    base: '16px',
    sm: '14px',
    lg: '18px',
    xl: '20px',
    '2xl': '24px',
    '3xl': '30px',
  },
  large: {
    base: '18px',
    sm: '16px',
    lg: '20px',
    xl: '24px',
    '2xl': '28px',
    '3xl': '36px',
  },
};

export const FontProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [fontFamily, setFontFamilyState] = useState<FontFamily>(() => {
    const saved = localStorage.getItem('fontFamily');
    return (saved as FontFamily) || 'Inter';
  });

  const [fontSize, setFontSizeState] = useState<FontSize>(() => {
    const saved = localStorage.getItem('fontSize');
    return (saved as FontSize) || 'medium';
  });

  const setFontFamily = (font: FontFamily) => {
    setFontFamilyState(font);
    localStorage.setItem('fontFamily', font);
  };

  const setFontSize = (size: FontSize) => {
    setFontSizeState(size);
    localStorage.setItem('fontSize', size);
  };

  useEffect(() => {
    // Apply font family to document
    document.documentElement.style.setProperty('--font-family', fontFamily);
    
    // Apply font size variables to document
    const sizes = FONT_SIZE_MAP[fontSize];
    Object.entries(sizes).forEach(([key, value]) => {
      document.documentElement.style.setProperty(`--font-size-${key}`, value);
    });
  }, [fontFamily, fontSize]);

  return (
    <FontContext.Provider value={{ fontFamily, fontSize, setFontFamily, setFontSize }}>
      {children}
    </FontContext.Provider>
  );
};

export const useFont = () => {
  const context = useContext(FontContext);
  if (context === undefined) {
    throw new Error('useFont must be used within a FontProvider');
  }
  return context;
};
