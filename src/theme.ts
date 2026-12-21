'use client';
import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    primary: { main: '#3B5BDB' },
    success: { main: '#0B6B50', light: '#E3F5EE' },
    warning: { main: '#8A5300', light: '#FFF1D6' },
    background: { default: '#F4F6FA', paper: '#FFFFFF' },
    text: { primary: '#141C2B', secondary: '#55607A' },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'var(--font-inter), system-ui, sans-serif',
    h1: { fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.5px' },
    h6: { fontSize: '1.0625rem', fontWeight: 600 },
  },
  components: {
    MuiPaper: { defaultProps: { variant: 'outlined' }, styleOverrides: { root: { borderColor: '#E1E6F0' } } },
  },
});
