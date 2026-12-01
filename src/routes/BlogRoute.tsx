import { lazy } from 'react';
import { AUDIENCES, POSTS } from '../components/blog/blogData';
import { PageTitle } from '../lib/title';
import NotFoundPage from '../pages/NotFoundPage';

const BlogListPage = lazy(() => import('../pages/BlogListPage'));
const BlogPostPage = lazy(() => import('../pages/BlogPostPage'));

/** /blog/<audience> lists a blog; /blog/<audience>/<post> is a post. The posts load with these pages. */
export default function BlogRoute({ path }: { path: string }) {
  const m = path.match(/^\/blog(?:\/([^/]+))?(?:\/([^/]+))?$/);
  if (!m) return <NotFoundPage />;
  const audience = m[1] ? AUDIENCES.find((a) => a.id === m[1]) : AUDIENCES[0];
  if (!audience) return <NotFoundPage />;
  if (!m[2])
    return (
      <>
        <PageTitle page={`Blog: ${audience.label}`} />
        <BlogListPage key={path} audience={audience} />
      </>
    );
  const post = POSTS.find((p) => p.audience === audience.id && p.slug === m[2]);
  if (!post) return <NotFoundPage />;
  return (
    <>
      <PageTitle page={post.title} />
      <BlogPostPage key={path} post={post} audience={audience} />
    </>
  );
}
