const footerSections = [
  {
    id: 'FOOTER-01',
    title: 'About',
    links: [
      { label: 'Company', href: '#' },
      { label: 'Careers', href: '#' },
      { label: 'Press', href: '#' },
      { label: 'Contact', href: '#' },
    ],
  },
  {
    id: 'FOOTER-02',
    title: 'For Buyers',
    links: [
      { label: 'How it works', href: '#' },
      { label: 'Post requirements', href: '#' },
      { label: 'Pricing', href: '#' },
      { label: 'Trust & safety', href: '#' },
    ],
  },
  {
    id: 'FOOTER-03',
    title: 'For Sellers',
    links: [
      { label: 'Seller dashboard', href: '#' },
      { label: 'Leads', href: '#' },
      { label: 'Advertise products', href: '#' },
      { label: 'Support', href: '#' },
    ],
  },
  {
    id: 'FOOTER-04',
    title: 'Categories',
    links: [
      { label: 'Industrial supplies', href: '#' },
      { label: 'Electronics', href: '#' },
      { label: 'Packaging', href: '#' },
      { label: 'Textiles & apparel', href: '#' },
      { label: 'Machinery', href: '#' },
      { label: 'Building materials', href: '#' },
    ],
  },
  {
    id: 'FOOTER-05',
    title: 'Trust & Legal',
    links: [
      { label: 'Privacy policy', href: '#' },
      { label: 'Terms of use', href: '#' },
      { label: 'Supplier verification', href: '#' },
      { label: 'Payment protection', href: '#' },
    ],
  },
  {
    id: 'FOOTER-06',
    title: 'Support',
    links: [
      { label: 'Help center', href: '#' },
      { label: 'FAQs', href: '#' },
      { label: 'Report an issue', href: '#' },
      { label: 'System status', href: '#' },
    ],
  },
  {
    id: 'FOOTER-07',
    title: 'AI & Platform',
    links: [
      { label: 'AI match engine', href: '#' },
      { label: 'Smart RFQs', href: '#' },
      { label: 'Workflow automation', href: '#' },
      { label: 'API & integrations', href: '#' },
    ],
  },
  {
    id: 'FOOTER-08',
    title: 'Social & Connect',
    links: [
      { label: 'LinkedIn', href: '#' },
      { label: 'X / Twitter', href: '#' },
      { label: 'YouTube', href: '#' },
      { label: 'Newsletter', href: '#' },
    ],
  },
]

function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-100 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {footerSections.map((section) => (
            <div key={section.id} className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-[0.08em] text-slate-500">
                {section.title}
              </h2>
              <ul className="space-y-2">
                {section.links.map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      className="text-sm font-medium text-slate-700 transition hover:text-slate-900"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 border-t border-slate-100 pt-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <span className="text-base font-semibold text-slate-900">DealsDouble.AI</span>
              <span>Built for India&apos;s B2B trade 🇮🇳</span>
            </div>
            <div className="flex flex-wrap gap-3 text-sm text-slate-600">
              <span>© 2024 DealsDouble.AI</span>
              <span>All rights reserved.</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer




