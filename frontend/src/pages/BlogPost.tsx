import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { SEOHead } from '../components/SEOHead';
import { BLOG_POSTS, BlogPost as BlogPostType } from '../data/blogPosts';
import { 
  ArrowLeft, 
  Calendar, 
  Clock, 
  User, 
  Share2, 
  Sparkles, 
  ArrowRight, 
  ChevronDown, 
  ChevronUp, 
  Check, 
  CheckCircle2,
  ExternalLink
} from 'lucide-react';

export const BlogPost: React.FC<{ post?: BlogPostType }> = ({ post: propPost }) => {
  const { slug } = useParams<{ slug: string }>();
  const [copied, setCopied] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Allow passing post prop (for pre-rendering) or resolving via URL params
  const post = propPost || BLOG_POSTS.find((p) => p.slug === slug);

  if (!post) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 py-20 px-6 flex flex-col items-center justify-center text-center">
        <h1 className="text-3xl font-extrabold text-slate-900">Article Not Found</h1>
        <p className="text-sm text-slate-500 mt-2">The guide you are looking for has been moved or updated.</p>
        <a 
          href="/blog" 
          className="mt-6 px-5 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors"
        >
          Return to Blog
        </a>
      </div>
    );
  }

  const handleShare = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const schemaNodes: any[] = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://outreach.aditya07.me/" },
        { "@type": "ListItem", "position": 2, "name": "Blog", "item": "https://outreach.aditya07.me/blog" },
        { "@type": "ListItem", "position": 3, "name": post.title, "item": `https://outreach.aditya07.me/blog/${post.slug}` }
      ]
    },
    {
      "@context": "https://schema.org",
      "@type": "Article",
      "@id": `https://outreach.aditya07.me/blog/${post.slug}#article`,
      "headline": post.title,
      "description": post.metaDescription,
      "url": `https://outreach.aditya07.me/blog/${post.slug}`,
      "datePublished": post.datePublished,
      "dateModified": post.dateModified,
      "author": {
        "@type": "Person",
        "name": post.author.name,
        "url": post.author.url,
        "jobTitle": post.author.role
      },
      "publisher": {
        "@id": "https://outreach.aditya07.me/#organization"
      },
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": `https://outreach.aditya07.me/blog/${post.slug}`
      },
      "inLanguage": "en-US"
    }
  ];

  if (post.faqs && post.faqs.length > 0) {
    schemaNodes.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": post.faqs.map(faq => ({
        "@type": "Question",
        "name": faq.question,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": faq.answer
        }
      }))
    });
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-16 px-6 relative overflow-hidden flex flex-col items-center">
      <SEOHead 
        title={post.metaTitle}
        description={post.metaDescription}
        canonicalPath={`/blog/${post.slug}`}
        ogType="article"
        jsonLd={schemaNodes}
      />

      <div className="max-w-[800px] w-full space-y-8 z-10">
        <a
          href="/blog"
          className="inline-flex items-center gap-2 text-xs text-slate-500 hover:text-slate-900 transition-colors cursor-pointer font-bold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to all guides
        </a>

        {/* Article Header */}
        <header className="space-y-4 border-b border-slate-200 pb-8">
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold border border-blue-100">
              {post.category}
            </span>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {post.readTime}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {post.datePublished}
              </span>
            </div>
          </div>

          <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight leading-tight">
            {post.title}
          </h1>

          <p className="text-sm md:text-base text-slate-600 leading-relaxed font-medium">
            {post.summary}
          </p>

          <div className="pt-2 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold shadow-xs">
                {post.author.name.charAt(0)}
              </div>
              <div>
                <a 
                  href={post.author.url} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-xs font-bold text-slate-900 hover:text-blue-600 transition-colors flex items-center gap-1"
                >
                  {post.author.name}
                  <ExternalLink className="w-2.5 h-2.5 text-slate-400" />
                </a>
                <p className="text-[10px] text-slate-500">{post.author.role}</p>
              </div>
            </div>

            <button
              onClick={handleShare}
              className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 text-slate-600 hover:text-slate-900 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer bg-white"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  Copied link
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-slate-400" />
                  Share
                </>
              )}
            </button>
          </div>
        </header>

        {/* Article Body Content */}
        <article className="prose prose-slate max-w-none space-y-6 text-sm text-slate-700 leading-relaxed font-normal">
          <div 
            className="space-y-6"
            dangerouslySetInnerHTML={{
              __html: post.content
                .replace(/^## (.*$)/gim, '<h2 class="text-xl font-bold text-slate-900 tracking-tight pt-6 pb-2 border-b border-slate-100">$1</h2>')
                .replace(/^### (.*$)/gim, '<h3 class="text-base font-bold text-slate-900 tracking-tight pt-4 pb-1">$1</h3>')
                .replace(/^> (.*$)/gim, '<blockquote class="p-4 bg-slate-100 border-l-4 border-blue-600 rounded-r-xl text-slate-800 italic text-xs leading-relaxed my-4">$1</blockquote>')
                .replace(/```text([\s\S]*?)```/gim, '<div class="my-4 p-4 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto whitespace-pre border border-slate-800">$1</div>')
                .replace(/```bash([\s\S]*?)```/gim, '<div class="my-4 p-4 rounded-xl bg-slate-900 text-emerald-400 font-mono text-xs overflow-x-auto whitespace-pre border border-slate-800">$1</div>')
                .replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-slate-200 text-slate-800 font-mono text-[11px]">$1</code>')
                .replace(/\n\n/g, '<br/><br/>')
            }}
          />
        </article>

        {/* In-Article Contextual Product Banner */}
        <div className="p-8 rounded-3xl bg-slate-900 text-white space-y-4 shadow-xl border border-slate-800 mt-12">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-bold text-blue-400">
            <Sparkles className="w-4 h-4" />
            Outreach AI Solution
          </div>
          <h3 className="text-xl font-extrabold text-white">
            Put these recruiter outreach strategies on autopilot.
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed max-w-xl">
            Extract verified recruiter emails in your browser with our Chrome Extension and generate tailored, resume-aligned drafts sent through your own Gmail account with randomized safe delays.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <a 
              href="/pricing"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition-colors shadow-md shadow-blue-500/20"
            >
              View Pricing (₹299/mo) <ArrowRight className="w-3.5 h-3.5" />
            </a>
            <a 
              href="https://chromewebstore.google.com/detail/outreach-ai-%E2%80%94-email-extra/lghahidlejpibjojgiokdghjjpmkhcnc"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs transition-colors border border-slate-700"
            >
              Install Chrome Extension <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* FAQ Accordion Section if available */}
        {post.faqs && post.faqs.length > 0 && (
          <div className="border-t border-slate-200 pt-10 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Frequently Asked Questions</h3>
            <div className="space-y-2.5">
              {post.faqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div 
                    key={idx}
                    className={`border rounded-xl transition-all duration-200 ${
                      isOpen 
                        ? 'bg-slate-50 border-slate-300 shadow-xs' 
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <button
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <span className="text-xs font-bold text-slate-900">{faq.question}</span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-3.5 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-2">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer Navigation */}
        <div className="border-t border-slate-200 pt-8 flex items-center justify-between text-xs font-bold text-slate-600">
          <a href="/blog" className="hover:text-slate-900 flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Blog
          </a>
          <a href="/pricing" className="text-blue-600 hover:text-blue-700 flex items-center gap-1">
            Explore Outreach AI <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};

export default BlogPost;
