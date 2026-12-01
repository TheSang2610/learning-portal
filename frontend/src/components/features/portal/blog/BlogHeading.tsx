import type { ReactNode } from "react";

import SectionTitle from "@/src/components/common/SectionHeading";
import { BLOG } from "@/src/constants/portal/blog-page";

interface BlogHeadingProps {
  title: string;
  description: string;
  allPosts: string;
  /** Ten bo loc dang ap dung (ten chu de hoac "#the"); khong co = xem tat ca. */
  filterName?: string;
  /** Nam ngay duoi tieu de + mo ta, vd hang "Chu de noi bat" (BlogTagBar). */
  children?: ReactNode;
}

/** Tieu de trang /blog - doi theo chu de / the dang loc. */
export default function BlogHeading({
  title,
  description,
  allPosts,
  filterName,
  children,
}: BlogHeadingProps) {
  return (
    <div>
      <SectionTitle
        nhu="h1"
        tieuDe={filterName ?? title}
        moTa={description}
        // Dang loc thi mo mot duong ra ngay canh tieu de: tren man hinh hep, dai
        // danh muc nam tren cung co the da troi khoi tam nhin.
        viewAll={filterName ? BLOG.listHref : undefined}
        viewAllLabel={allPosts}
      />
      {children}
    </div>
  );
}
