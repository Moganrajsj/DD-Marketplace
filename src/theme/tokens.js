export const palette = {
  brand: '#2563eb',
  brandSoft: '#e0eaff',
  ink: '#0f172a',
  inkSubtle: '#475569',
  surface: '#ffffff',
  surfaceMuted: '#f6f7fb',
  border: '#e5e7eb',
  danger: '#e11d48',
  success: '#0ea5e9',
}

export const radii = {
  xs: 6,
  sm: 10,
  md: 12,
  lg: 16,
  xl: 20,
}

export const shadows = {
  soft: '0 10px 40px rgba(15, 23, 42, 0.08)',
  card: '0 16px 50px rgba(15, 23, 42, 0.12)',
}

export const antdTheme = {
  token: {
    colorPrimary: palette.brand,
    colorBgBase: palette.surfaceMuted,
    colorText: palette.ink,
    colorTextSecondary: palette.inkSubtle,
    colorBorder: palette.border,
    borderRadius: radii.md,
    fontFamily: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
    controlHeight: 38,
  },
  components: {
    Button: {
      controlHeight: 40,
      controlPaddingHorizontal: 14,
      borderRadius: radii.md,
    },
    Segmented: {
      controlHeight: 38,
      controlPaddingHorizontal: 10,
      borderRadius: radii.md,
      itemSelectedBg: palette.brand,
      itemSelectedColor: '#ffffff',
    },
    Dropdown: {
      controlItemBgActive: palette.surfaceMuted,
      borderRadius: radii.md,
      boxShadowSecondary: shadows.soft,
    },
    Layout: {
      headerBg: 'transparent',
      headerPadding: 0,
    },
  },
}

