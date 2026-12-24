export default function sitemap() {
  const baseUrl = process.env.APP_URL || 'http://localhost:3000';
  return [
    { url: `${baseUrl}/login`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/forgot-password`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.3 },
  ];
}
