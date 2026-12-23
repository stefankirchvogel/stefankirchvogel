import { getPermalink } from './utils/permalinks';

export const headerData = {
  links: [
    // Ein Eintrag mit `links: [{ text, href }]` statt `href` wird im Header zum Ausklappmenü.
    { text: 'Sichtbarkeit', href: getPermalink('/seo-berater') },
    { text: 'Data Engineering', href: getPermalink('/data-engineering') },
    { text: 'Data Analytics', href: getPermalink('/data-analytics') },
    { text: 'Über mich', href: getPermalink('/ueber-mich') },
  ],
  actions: [{ text: 'Kontakt', href: getPermalink('/kontakt') }],
};

export const footerData = {
  beschreibung: 'Experte für SEO, Daten und KI aus Köln. Ihr Unternehmen verdient es, gesehen zu werden.',
  links: [
    {
      title: 'Leistungen',
      links: [
        { text: 'SEO-Berater', href: getPermalink('/seo-berater') },
        { text: 'Data Engineering', href: getPermalink('/data-engineering') },
        { text: 'Data Analytics', href: getPermalink('/data-analytics') },
      ],
    },
  ],
  kontakt: [
    { text: 'E-Mail', href: 'mailto:stefan@kirchvogel.tech' },
    { text: 'Telefon', href: 'tel:+491731627054' },
    { text: 'LinkedIn', href: 'https://www.linkedin.com/in/stefan-kirchvogel' },
  ],
  secondaryLinks: [
    { text: 'Impressum', href: getPermalink('/impressum') },
    { text: 'Datenschutz', href: getPermalink('/datenschutz') },
  ],
  footNote: `© ${new Date().getFullYear()} Stefan Kirchvogel. Alle Rechte vorbehalten.`,
};
