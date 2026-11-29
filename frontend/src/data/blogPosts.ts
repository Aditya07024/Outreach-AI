import blogPostsJson from './blogPosts.json';

export interface BlogPost {
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  category: 'Recruiter Outreach' | 'Job Application Emails' | 'AI Email Automation' | 'LinkedIn Networking' | 'Cold Email Writing' | 'Job Search Productivity';
  author: {
    name: string;
    role: string;
    url: string;
  };
  datePublished: string;
  dateModified: string;
  readTime: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  summary: string;
  content: string;
  faqs?: Array<{ question: string; answer: string }>;
  tags: string[];
}

export const BLOG_POSTS: BlogPost[] = blogPostsJson as BlogPost[];
