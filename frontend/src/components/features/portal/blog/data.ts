import { BLOG } from "@/src/constants/portal/blog-page";
import type {
  BlogPost,
  PostListResponse,
  PostSort,
  TagCount,
  Topic,
} from "@/src/services/post";
import { GOC_API, fetchFromServer } from "@/src/services/serverFetch";

const RONG: PostListResponse = { posts: [], total: 0, page: 1, totalPages: 1 };

/** Bo loc cua /blog, lay tu duong dan (?topic=, ?tag=). Chuoi rong = khong loc. */
export interface BlogFilter {
  topic: string;
  tag: string;
}

/** GET /api/posts o may chu. Hong thi tra danh sach rong chu khong nem loi. */
function fetchPosts(p: {
  limit: number;
  page?: number;
  topic?: string;
  tag?: string;
  sort?: PostSort;
}) {
  const qs = new URLSearchParams({ page: String(p.page ?? 1), limit: String(p.limit) });
  if (p.topic) qs.set("topic", p.topic);
  if (p.tag) qs.set("tag", p.tag);
  if (p.sort) qs.set("sort", p.sort);
  return fetchFromServer<PostListResponse>(
    BLOG.postsApi(qs.toString()),
    RONG,
    BLOG.revalidate,
  );
}

/** Danh sach bai theo bo loc + trang (che do co loc cua /blog). */
export function getPostList(filter: BlogFilter, page: number) {
  // Loc qua DUONG DAN chu khong qua trang thai client: nho vay trang van dung
  // san duoc, chia se link ra ngoai van giu bo loc, va nut Back cua trinh
  // duyet hoat dong dung.
  return fetchPosts({ ...filter, page, limit: BLOG.pageSize });
}

/**
 * Du lieu can o moi che do cua /blog: chu de kem so bai (danh muc), the noi bat
 * (hang chip duoi tieu de) va bai moi nhat (cot trai).
 */
export async function getBlogCommon() {
  const [topics, tags, latest] = await Promise.all([
    fetchFromServer<Topic[]>(BLOG.topicsApi, [], BLOG.revalidate),
    fetchFromServer<TagCount[]>(BLOG.tagsApi(BLOG.tagCloudSize), [], BLOG.revalidate),
    fetchPosts({ limit: BLOG.latestSize }),
  ]);
  return { topics, tags, latest: latest.posts };
}

/** Bai doc nhieu nhat (tong luot xem, khong theo tuan) cho dai truot ngang. */
export async function getPopularPosts(): Promise<BlogPost[]> {
  return (await fetchPosts({ limit: BLOG.popularSize, sort: "views" })).posts;
}

/**
 * Moi chu de co bai: vai bai moi nhat. Goi song song; chu de chua co bai thi
 * khong goi - biet duoc nho so bai trong danh sach chu de.
 */
export async function getTopicSections(topics: Topic[]) {
  const withPosts = topics.filter((t) => t.count > 0);
  const lists = await Promise.all(
    withPosts.map((t) => fetchPosts({ topic: t.slug, limit: BLOG.topicSectionSize })),
  );
  return withPosts
    .map((topic, i) => ({ topic, posts: lists[i].posts }))
    .filter((s) => s.posts.length > 0);
}

/** Mot bai theo slug; null khi khong co hoac loi mang. */
export async function getPost(slug: string): Promise<BlogPost | null> {
  try {
    const res = await fetch(`${GOC_API}${BLOG.postApi(slug)}`, {
      next: { revalidate: BLOG.revalidate },
    });
    if (!res.ok) return null;
    return (await res.json()) as BlogPost;
  } catch {
    return null;
  }
}

/**
 * Duong dan /blog tu bo loc. Chi them ?page khi > 1. Muon giu bo loc dang
 * chon khi sang trang thi truyen ca no vao: buildBlogPath({ ...filter, page }).
 */
export function buildBlogPath(p: {
  topic?: string;
  tag?: string;
  page?: number;
}): string {
  const u = new URLSearchParams();
  if (p.topic) u.set("topic", p.topic);
  if (p.tag) u.set("tag", p.tag);
  if (p.page && p.page > 1) u.set("page", String(p.page));
  const s = u.toString();
  return s ? `${BLOG.listHref}?${s}` : BLOG.listHref;
}
