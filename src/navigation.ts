import { getPermalink } from './utils/permalinks';

export const headerData = {
  links: [
    {
      text: 'Leistungen',
      links: [
        { text: 'SEO Berater', href: getPermalink('/seo-berater') },
        { text: 'Data Engineering', href: getPermalink('/data-engineering') },
        { text: 'Data Analytics', href: getPermalink('/data-analytics') },
      ],
    },
    { text: 'Über mich', href: getPermalink('/ueber-mich') },
  ],
  actions: [{ text: 'Kontakt', href: getPermalink('/#kontakt') }],
};

export const footerData = {
  links: [
    {
      title: 'Leistungen',
      links: [
        { text: 'SEO Berater', href: getPermalink('/seo-berater') },
        { text: 'Data Engineering', href: getPermalink('/data-engineering') },
        { text: 'Data Analytics', href: getPermalink('/data-analytics') },
      ],
    },
    {
      title: 'Stefan Kirchvogel',
      links: [
        { text: 'Über mich', href: getPermalink('/ueber-mich') },
        { text: 'Kontakt', href: getPermalink('/#kontakt') },
      ],
    },
  ],
  secondaryLinks: [
    { text: 'Impressum', href: getPermalink('/impressum') },
    { text: 'Datenschutz', href: getPermalink('/datenschutz') },
  ],
  socialLinks: [
    { ariaLabel: 'LinkedIn', icon: 'tabler:brand-linkedin', href: 'https://www.linkedin.com/in/stefan-kirchvogel' },
  ],
  footNote: `© ${new Date().getFullYear()} Stefan Kirchvogel · IT- & Unternehmensberatung Köln`,
};