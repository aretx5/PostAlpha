import './globals.css';

export const metadata = {
  title: 'PostAlpha — Free social media automation, AI tools and community',
  description: 'Post to all your accounts in one click, write blog articles with AI, make reels and carousels, and learn from other creators. One free account for every tool and the community.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
