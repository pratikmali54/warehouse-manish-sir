export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/login', '/forgot-password', '/reset-password'],
        disallow: [
          '/dashboard',
          '/masters',
          '/vendors',
          '/purchases',
          '/inventory',
          '/warehouses',
          '/sales',
          '/dispatch',
          '/reports',
          '/settings',
          '/api/',
        ],
      },
    ],
    sitemap: `${process.env.APP_URL || 'http://localhost:3000'}/sitemap.xml`,
  };
}
