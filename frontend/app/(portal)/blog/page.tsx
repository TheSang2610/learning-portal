import {
  BlogCategoryNav,
  BlogHeading,
  BlogOverview,
  BlogPager,
  BlogPostList,
  BlogShell,
  BlogSidebar,
  BlogTagBar,
  buildBlogPath,
  getBlogCommon,
  getPopularPosts,
  getPostList,
  getTopicSections,
} from "@/src/components/features/portal/blog";
import { BLOG } from "@/src/constants/portal/blog-page";

export const metadata = BLOG.metadata;

export const revalidate = 30;

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string; tag?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const topic = sp.topic ?? "";
  const tag = sp.tag ?? "";
  const page = Math.max(1, Number(sp.page) || 1);

  // Co loc (chu de / the) hoac tu trang 2 tro di: danh sach bai + phan trang.
  // Con lai la trang tong quan: doc nhieu nhat, banner, tung chu de.
  const filtered = Boolean(topic || tag) || page > 1;

  const [common, list, popular] = await Promise.all([
    getBlogCommon(),
    filtered ? getPostList({ topic, tag }, page) : null,
    filtered ? [] : getPopularPosts(),
  ]);
  // Phai co so bai cua tung chu de moi biet goi chu de nao, nen day la luot
  // thu hai (ben trong van goi song song).
  const sections = filtered ? [] : await getTopicSections(common.topics);

  const activeTopic = common.topics.find((t) => t.slug === topic);
  const filterName = activeTopic?.name ?? (tag ? BLOG.list.tagTitle(tag) : undefined);

  return (
    <BlogShell
      nav={<BlogCategoryNav topics={common.topics} topic={topic} tag={tag} />}
      sidebar={<BlogSidebar latest={common.latest} />}
    >
      <BlogHeading {...BLOG.list} filterName={filterName}>
        {/* Ca hai che do (tong quan / dang loc) deu co hang chu de noi bat. */}
        <BlogTagBar tags={common.tags} tag={tag} />
      </BlogHeading>

      {list ? (
        <>
          <BlogPostList posts={list.posts} topic={topic} tag={tag} />

          {list.totalPages > 1 && (
            <BlogPager
              page={page}
              currentPage={list.page}
              totalPages={list.totalPages}
              hrefFor={(p) => buildBlogPath({ topic, tag, page: p })}
            />
          )}
        </>
      ) : (
        <BlogOverview popular={popular} sections={sections} />
      )}
    </BlogShell>
  );
}
