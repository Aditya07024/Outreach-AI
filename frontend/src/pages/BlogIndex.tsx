import React, { useState } from 'react';
import { SEOHead } from '../components/SEOHead';
import { BLOG_POSTS, BlogPost } from '../data/blogPosts';
import { 
  ArrowLeft, 
  BookOpen, 
  Calendar, 
  Clock, 
  ArrowRight, 
  User, 
  Sparkles,
  ChevronRight
} from 'lucide-react';

export const BlogIndex: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = ['All', 'Recruiter Outreach', 'Job Application Emails', 'AI Email Automation', 'Cold Email Writing', 'Job Search Productivity', 'LinkedIn Networking'];

  const filteredPosts = selectedCategory === 'All' 
    ? BLOG_POSTS 
    : BLOG_POSTS.filter(post => post.category === selectedCategory);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-16 px-6 relative overflow-hidden flex flex-col items-center">
      <SEOHead 
        title="Recruiter Outreach, Cold Email & Career Guides | Outreach AI Blog"
        description="Actionable guides, proven cold email templates, and AI outreach workflows for job seekers, software engineers, and career switchers."
        canonicalPath="/blog"
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://outreach.aditya07.me/" },
              { "@type": "ListItem", "position": 2, "name": "Blog", "item": "https://outreach.aditya07.me/blog" }
            ]
          },
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            "@id": "https://outreach.aditya07.me/blog#collection",
            "name": "Outreach AI Engineering & Career Guides",
            "description": "Actionable guides, proven cold email templates, and AI outreach workflows.",
            "url": "https://outreach.aditya07.me/blog",
            "isPartOf": {
              "@id": "https://outreach.aditya07.me/#website"
            }
          }
        ]}
      />

      <div className="max-w-[1000px] w-full space-y-8 z-10">
        <a
          href="/"
          className="inline-flex items-center gap-2 text-xs text-slate-500 hover:text-slate-900 transition-colors cursor-pointer font-bold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to home
        </a>

        {/* Header */}
        <div className="flex items-center gap-3 border-b border-slate-200 pb-6">
          <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 flex items-center justify-center shadow-xs">
            <BookOpen className="w-6 h-6 text-slate-800" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Outreach AI Blog &amp; Guides</h1>
            <p className="text-xs text-slate-500 mt-1">
              Battle-tested recruiter cold email templates, AI automation playbooks, and career outreach strategies.
            </p>
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Post Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredPosts.map((post) => (
            <article 
              key={post.slug}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group hover:border-slate-300 relative"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold border border-blue-100">
                    {post.category}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {post.readTime}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      {post.datePublished}
                    </span>
                  </div>
                </div>

                <h2 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug">
                  <a href={`/blog/${post.slug}`}>
                    {post.title}
                  </a>
                </h2>

                <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                  {post.summary}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                  <User className="w-3 h-3 text-slate-400" />
                  {post.author.name}
                </span>

                <a 
                  href={`/blog/${post.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors"
                >
                  Read guide <ChevronRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
          ))}
        </div>

        {/* Call to action card */}
        <div className="p-8 rounded-3xl bg-gradient-to-r from-blue-600 to-indigo-700 text-white space-y-4 shadow-lg">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-bold text-blue-200">
            <Sparkles className="w-4 h-4" />
            Supercharge Your Outreach
          </div>
          <h2 className="text-2xl font-black text-white">Stop manually typing 50 recruiter emails a day.</h2>
          <p className="text-xs text-blue-100 max-w-xl leading-relaxed">
            Extract verified recruiter contacts with our Chrome extension and generate tailored, resume-aligned drafts sent through your authentic Gmail account.
          </p>
          <div className="pt-2">
            <a 
              href="/pricing"
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-white text-blue-900 font-bold rounded-xl text-xs hover:bg-blue-50 transition-colors shadow-sm"
            >
              Explore Pricing Plans <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlogIndex;
