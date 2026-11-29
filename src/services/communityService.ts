import { CommunityPost, CommunityComment } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'https://ssc-notebox-api.workers.dev';
const LOCAL_STORAGE_POSTS_KEY = 'ssc_community_posts_v1';

// Seed community posts for instant student engagement
const INITIAL_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: 'post_1',
    authorName: 'Sakib Hasan',
    authorRole: 'student',
    title: 'Physics Ch 3: applying conservation of momentum in problems',
    content: 'When a gun fires a bullet it recoils backwards. Does anyone know a quick shortcut to find the recoil velocity? Please share.',
    subject: 'Physics',
    chapter: 'Chapter 3: Force',
    upvotes: 18,
    commentsCount: 3,
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    status: 'approved'
  },
  {
    id: 'post_2',
    authorName: 'Fariha Tanjim',
    authorRole: 'student',
    title: 'Rhymes to remember the periodic table and find valency',
    content: 'I made some fun rhymes to remember Group 1 and Group 2 elements. If anyone has notes on the nature of Group 14 and 15 oxides, please share.',
    subject: 'Chemistry',
    chapter: 'Chapter 4: Periodic Table',
    upvotes: 24,
    commentsCount: 5,
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    status: 'approved'
  },
  {
    id: 'post_3',
    authorName: 'Tanvir Ahmed',
    authorRole: 'student',
    title: 'Higher Math trigonometry 8.3: quadrants and angle conversion',
    content: 'With the n·(π/2) ± θ rule I forget which ratio is positive or negative in each quadrant during the exam. Is there an easy way to remember?',
    subject: 'Higher Mathematics',
    chapter: 'Chapter 8: Trigonometry',
    upvotes: 14,
    commentsCount: 2,
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    status: 'approved'
  }
];

export async function getCommunityPosts(subject?: string): Promise<CommunityPost[]> {
  // 1. Try Cloudflare Worker backend
  try {
    const url = new URL(`${API_BASE}/api/community/posts`);
    if (subject && subject !== 'all') {
      url.searchParams.set('subject', subject);
    }
    const res = await fetch(url.toString());
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.posts) && data.posts.length > 0) {
        return data.posts;
      }
    }
  } catch {
    // Backend offline / development mode
  }

  // 2. Fallback to LocalStorage + Initial Seeds
  const saved = localStorage.getItem(LOCAL_STORAGE_POSTS_KEY);
  let posts: CommunityPost[] = saved ? JSON.parse(saved) : INITIAL_COMMUNITY_POSTS;

  if (subject && subject !== 'all') {
    posts = posts.filter(p => (p.subject || p.subjectId || '').toLowerCase() === subject.toLowerCase());
  }

  return posts;
}

export async function createCommunityPost(post: {
  authorName: string;
  title: string;
  content: string;
  subject: string;
  chapter?: string;
}): Promise<CommunityPost> {
  // Sanitize content against public emails/phone numbers
  const sanitizedContent = sanitizePostContent(post.content);

  const newPost: CommunityPost = {
    id: `post_${Date.now()}`,
    authorName: post.authorName.trim() || 'Student',
    authorRole: 'student',
    title: post.title.trim(),
    content: sanitizedContent,
    subject: post.subject,
    chapter: post.chapter?.trim(),
    upvotes: 0,
    commentsCount: 0,
    createdAt: new Date().toISOString(),
    status: 'approved'
  };

  // Try API
  try {
    const res = await fetch(`${API_BASE}/api/community/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newPost)
    });
    if (res.ok) {
      const data = await res.json();
      if (data.post) return data.post;
    }
  } catch {
    // API not reachable
  }

  // Save to LocalStorage
  const saved = localStorage.getItem(LOCAL_STORAGE_POSTS_KEY);
  const currentPosts: CommunityPost[] = saved ? JSON.parse(saved) : INITIAL_COMMUNITY_POSTS;
  const updated = [newPost, ...currentPosts];
  localStorage.setItem(LOCAL_STORAGE_POSTS_KEY, JSON.stringify(updated));

  return newPost;
}

export async function upvotePost(postId: string): Promise<number> {
  const saved = localStorage.getItem(LOCAL_STORAGE_POSTS_KEY);
  const currentPosts: CommunityPost[] = saved ? JSON.parse(saved) : INITIAL_COMMUNITY_POSTS;

  let newUpvotes = 0;
  const updated = currentPosts.map(p => {
    if (p.id === postId) {
      p.upvotes += 1;
      newUpvotes = p.upvotes;
    }
    return p;
  });

  localStorage.setItem(LOCAL_STORAGE_POSTS_KEY, JSON.stringify(updated));
  return newUpvotes;
}

function sanitizePostContent(text: string): string {
  // Filter phone numbers & direct emails for student safety
  const phoneRegex = /(\+?88)?01[3-9]\d{8}/g;
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

  return text
    .replace(phoneRegex, '[personal number hidden]')
    .replace(emailRegex, '[email hidden]');
}
