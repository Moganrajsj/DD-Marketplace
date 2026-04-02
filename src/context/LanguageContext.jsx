import { createContext, useContext, useState, useMemo, useEffect } from 'react'

const LanguageContext = createContext(null)

const translations = {
  en: {
    nav_overview: 'Overview',
    nav_search: 'Search Products',
    nav_rfq: 'Post Requirement',
    nav_messages: 'Messages',
    nav_orders: 'Orders',
    nav_leads: 'Leads / RFQs',
    nav_products: 'Products',
    nav_suppliers: 'Suppliers',
    nav_bulk: 'Bulk Deals',
    nav_fast: 'Fast Delivery',
    cta_post: 'Post Requirement',
    switch_seller: 'Switch to Seller (mock)',
    profile: 'Profile',
    become_seller: 'Become seller',
    login: 'Login',
    ai_tagline: 'AI-powered B2B discovery',
  },
  hi: {
    nav_products: 'उत्पाद',
    nav_suppliers: 'सप्लायर्स',
    nav_bulk: 'बल्क डील्स',
    nav_fast: 'तेज़ डिलीवरी',
    cta_post: 'ज़रूरत पोस्ट करें',
    switch_seller: 'सेलर मोड (मॉक)',
    profile: 'प्रोफ़ाइल',
    become_seller: 'सेलर बनें',
    login: 'लॉगिन',
    ai_tagline: 'AI संचालित B2B डिस्कवरी',
  },
  ta: {
    nav_products: 'தயாரிப்புகள்',
    nav_suppliers: 'வழங்குநர்கள்',
    nav_bulk: 'மொத்த சலுகைகள்',
    nav_fast: 'வேகமான டெலிவரி',
    cta_post: 'தேவையை பதிவிடவும்',
    switch_seller: 'விற்பனையாளர் மோடு (mock)',
    profile: 'சுயவிவரம்',
    become_seller: 'விற்பனையாளர் ஆக',
    login: 'உள்நுழை',
    ai_tagline: 'AI மூலம் இயங்கும் B2B கண்டுபிடிப்பு',
  },
  ml: {
    nav_products: 'ഉൽപ്പന്നങ്ങൾ',
    nav_suppliers: 'വിതരണക്കാർ',
    nav_bulk: 'ബൾക്ക് ഡീലുകൾ',
    nav_fast: 'വേഗം ഡെലിവറി',
    cta_post: 'ആവശ്യകം പോസ്റ്റ് ചെയ്യുക',
    switch_seller: 'വില്പന മോഡ് (mock)',
    profile: 'പ്രൊഫൈൽ',
    become_seller: 'വില്പനക്കാരനാകുക',
    login: 'ലോഗിൻ',
    ai_tagline: 'AI ఆధാരിത B2B കണ്ടെത്തൽ',
  },
  te: {
    nav_products: 'ఉత్పత్తులు',
    nav_suppliers: 'సరఫరాదారులు',
    nav_bulk: 'బల్క్ డీల్స్',
    nav_fast: 'త్వరిత డెలివరీ',
    cta_post: 'అవసరం పోస్ట్ చేయండి',
    switch_seller: 'సెల్లర్ మోడ్ (mock)',
    profile: 'ప్రొఫైల్',
    become_seller: 'సెల్లర్ అవ్వండి',
    login: 'లాగిన్',
    ai_tagline: 'AI ఆధారిత B2B డిస్కవరీ',
  },
  kn: {
    nav_products: 'ಉತ್ಪನ್ನಗಳು',
    nav_suppliers: 'ಪೂರೈಕೆದಾರರು',
    nav_bulk: 'ಬಲ್ಕ್ ಡೀಲ್ಸ್',
    nav_fast: 'ವೇಗದ ವಿತರಣೆ',
    cta_post: 'ಅವಶ್ಯಕತೆ ಪೋಸ್ಟ್ ಮಾಡಿ',
    switch_seller: 'ಮಾರಾಟಗಾರ ಮೋಡ್ (mock)',
    profile: 'ಪ್ರೊಫೈಲ್',
    become_seller: 'ಮಾರಾಟಗಾರರಾಗಿ',
    login: 'ಲಾಗಿನ್',
    ai_tagline: 'AI ಚಾಲಿತ B2B ಡಿಸ್ಕವರಿ',
  },
}

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => {
    if (typeof window === 'undefined') return 'en'
    return localStorage.getItem('ddai_lang') || 'en'
  })

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('ddai_lang', lang)
    }
  }, [lang])

  const value = useMemo(() => {
    const dict = translations[lang] || translations.en
    const t = (key) => dict[key] || translations.en[key] || key
    return { lang, setLang, t }
  }, [lang])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export const useLanguage = () => useContext(LanguageContext)

